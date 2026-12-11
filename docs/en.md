# Swegon CASA

Local control of a Swegon CASA ventilation unit (heat-recovery ventilation) over Modbus TCP. No cloud, no account.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Swegon CASA** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The unit speaks Modbus RTU on its serial terminals. Expose it on your network with its Modbus gateway or a serial-to-Ethernet converter (for example a USR-W610 wired to the Modbus terminals), then fill in:

- **Unit address**: IP address or host name of the gateway.
- **Modbus port**: 502 by default.
- **Modbus slave id**: 16 on most CASA units.
- **Refresh interval**: from 60 s to 3600 s.

Use the **Test the connection** button to check the link. The register map follows the Swegon CASA Modbus list (R4-C); a register your model does not implement is simply skipped.

## Usage

Click **Scan** to add the **Swegon CASA** device. It exposes the air temperatures (fresh, supply, extract, waste), CO2, humidity, fan speeds, the heat exchanger bypass, defrost, and the hours left before the next service. You can change the **fan mode** (1 away, 2 home, 3 boost), the **temperature setpoint** (16 to 23 °C) and the **fireplace function**.

## Scenes and dashboards

- **Triggers**: _Fan mode changed_ (filter on the new mode), _Defrost started_, _Service due_.
- **Actions**: _Set the fan mode_, _Set the temperature setpoint_, _Fireplace function_, _Refresh the unit_ (outputs: fan mode and supply air temperature).
- **Widget** _Ventilation_: supply air, CO2, unit state, fan mode, and three buttons to switch mode.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-swegon-casa/issues).
