// -----------------------------------------------------------------------------
// Minimal Modbus TCP client (the SDK is the only runtime dependency).
//
// A Swegon CASA unit speaks Modbus RTU on its serial port; a serial-to-Ethernet
// gateway (or the unit's own SEC/SEM module) exposes it as Modbus TCP, which is
// what this client talks. Only the three functions the integration needs:
// read holding registers (0x03), read input registers (0x04) and write one
// holding register (0x06).
// -----------------------------------------------------------------------------

import net from 'node:net';

export const FUNCTION_CODES = {
  READ_HOLDING: 0x03,
  READ_INPUT: 0x04,
  WRITE_SINGLE: 0x06,
};

const MBAP_LENGTH = 7;

export class ModbusError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'ModbusError';
    // Modbus exception code (2 = illegal address...), when the unit refused.
    this.code = code;
  }
}

export class ModbusClient {
  constructor({ host, port = 502, unitId = 16, timeoutMs = 5000 }) {
    this.host = host;
    this.port = port;
    this.unitId = unitId;
    this.timeoutMs = timeoutMs;
    this.socket = null;
    this.transactionId = 0;
    this.pending = null;
    this.buffer = Buffer.alloc(0);
  }

  connect() {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: this.host, port: this.port });
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new ModbusError(`Connection to ${this.host}:${this.port} timed out`));
      }, this.timeoutMs);
      socket.once('connect', () => {
        clearTimeout(timer);
        this.socket = socket;
        socket.on('data', (chunk) => this.onData(chunk));
        socket.on('error', (err) => this.fail(err));
        socket.on('close', () => this.fail(new ModbusError('Connection closed')));
        resolve();
      });
      socket.once('error', (err) => {
        clearTimeout(timer);
        reject(new ModbusError(`Cannot reach ${this.host}:${this.port}: ${err.message}`));
      });
    });
  }

  close() {
    this.socket?.destroy();
    this.socket = null;
  }

  fail(err) {
    if (this.pending) {
      const { reject, timer } = this.pending;
      clearTimeout(timer);
      this.pending = null;
      reject(err);
    }
  }

  onData(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (this.buffer.length >= MBAP_LENGTH) {
      // `length` counts the unit id byte and the PDU.
      const frameLength = 6 + this.buffer.readUInt16BE(4);
      if (this.buffer.length < frameLength) {
        return;
      }
      const frame = this.buffer.subarray(0, frameLength);
      this.buffer = this.buffer.subarray(frameLength);
      if (this.pending && frame.readUInt16BE(0) === this.pending.transactionId) {
        const { resolve, timer } = this.pending;
        clearTimeout(timer);
        this.pending = null;
        resolve(frame.subarray(MBAP_LENGTH));
      }
    }
  }

  // One request in flight at a time: the units answer slowly and serially.
  request(pdu) {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new ModbusError('Not connected'));
        return;
      }
      this.transactionId = (this.transactionId + 1) & 0xffff;
      const header = Buffer.alloc(MBAP_LENGTH);
      header.writeUInt16BE(this.transactionId, 0);
      header.writeUInt16BE(0, 2);
      header.writeUInt16BE(pdu.length + 1, 4);
      header.writeUInt8(this.unitId, 6);
      const timer = setTimeout(() => {
        this.pending = null;
        reject(new ModbusError('The unit did not answer in time'));
      }, this.timeoutMs);
      this.pending = { transactionId: this.transactionId, resolve, reject, timer };
      this.socket.write(Buffer.concat([header, pdu]));
    }).then((response) => {
      if (response[0] & 0x80) {
        throw new ModbusError(`Modbus exception ${response[1]}`, response[1]);
      }
      return response;
    });
  }

  async readRegisters(functionCode, address, count = 1) {
    const pdu = Buffer.alloc(5);
    pdu.writeUInt8(functionCode, 0);
    pdu.writeUInt16BE(address, 1);
    pdu.writeUInt16BE(count, 3);
    const response = await this.request(pdu);
    const values = [];
    for (let i = 0; i < count; i += 1) {
      values.push(response.readUInt16BE(2 + i * 2));
    }
    return values;
  }

  async writeRegister(address, value) {
    const pdu = Buffer.alloc(5);
    pdu.writeUInt8(FUNCTION_CODES.WRITE_SINGLE, 0);
    pdu.writeUInt16BE(address, 1);
    pdu.writeUInt16BE(value & 0xffff, 3);
    await this.request(pdu);
  }
}

/**
 * Open a connection, run `fn(client)`, always close it. The units accept few
 * simultaneous sessions: never keep one open between two polls.
 */
export async function withModbus(options, fn) {
  const client = new ModbusClient(options);
  await client.connect();
  try {
    return await fn(client);
  } finally {
    client.close();
  }
}
