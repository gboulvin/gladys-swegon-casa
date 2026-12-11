// Test helper (not a test): a fake Modbus TCP unit on the loopback interface.
// Unknown registers answer the Modbus exception 2, like a unit that does not
// implement them.

import net from 'node:net';

export const DEFAULT_INPUT = {
  6200: 0xfff6, // -1.0 °C (signed)
  6202: 195,
  6203: 215,
  6204: 80,
  6212: 640,
  6213: 45,
  6300: 3,
  6302: 40,
  6303: 38,
  6327: 0,
  6334: 0,
  6340: 1,
  6342: 1200,
};
export const DEFAULT_HOLDING = { 5000: 2, 5001: 0, 5100: 20 };

export async function startFakeUnit({ input = DEFAULT_INPUT, holding = DEFAULT_HOLDING } = {}) {
  const registers = { 3: { ...holding }, 4: { ...input } };
  const writes = [];
  const server = net.createServer((socket) => {
    socket.on('data', (frame) => {
      const fc = frame[7];
      const address = frame.readUInt16BE(8);
      let pdu;
      if (fc === 6) {
        const value = frame.readUInt16BE(10);
        registers[3][address] = value;
        writes.push({ address, value });
        pdu = frame.subarray(7, 12);
      } else if (registers[fc]?.[address] === undefined) {
        pdu = Buffer.from([fc | 0x80, 2]);
      } else {
        pdu = Buffer.alloc(4);
        pdu.writeUInt8(fc, 0);
        pdu.writeUInt8(2, 1);
        pdu.writeUInt16BE(registers[fc][address], 2);
      }
      const header = Buffer.alloc(7);
      frame.copy(header, 0, 0, 2);
      header.writeUInt16BE(pdu.length + 1, 4);
      header.writeUInt8(frame[6], 6);
      socket.write(Buffer.concat([header, pdu]));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    port: server.address().port,
    registers,
    writes,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
