# Swegon CASA

Control local de una ventilación Swegon CASA (recuperación de calor) por Modbus TCP. Sin nube, sin cuenta.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Swegon CASA** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La unidad habla Modbus RTU en sus bornes serie. Expóngala en su red con su pasarela Modbus o un conversor serie-Ethernet (por ejemplo un USR-W610 conectado a los bornes Modbus) y rellene:

- **Dirección de la unidad**: dirección IP o nombre de host de la pasarela.
- **Puerto Modbus**: 502 por defecto.
- **ID de esclavo Modbus**: 16 en la mayoría de unidades CASA.
- **Intervalo de actualización**: de 60 s a 3600 s.

El botón **Probar la conexión** comprueba el enlace. El mapa de registros sigue la lista Modbus de Swegon CASA (R4-C); un registro que su modelo no implementa simplemente se omite.

## Uso

Haga clic en **Escanear** para añadir el dispositivo **Swegon CASA**. Expone las temperaturas del aire (exterior, impulsión, extracción, expulsión), CO2, humedad, velocidades de los ventiladores, bypass del intercambiador, desescarche y las horas hasta el próximo mantenimiento. Puede cambiar el **modo de ventilación** (1 ausente, 2 en casa, 3 intensivo), la **consigna de temperatura** (16 a 23 °C) y la **función chimenea**.

## Escenas y paneles

- **Disparadores**: _Modo de ventilación cambiado_ (filtro por el nuevo modo), _Desescarche iniciado_, _Mantenimiento pendiente_.
- **Acciones**: _Ajustar el modo de ventilación_, _Ajustar la consigna de temperatura_, _Función chimenea_, _Actualizar la unidad_ (salidas: modo y temperatura de impulsión).
- **Widget** _Ventilación_: aire de impulsión, CO2, estado de la unidad, modo de ventilación y tres botones para cambiar de modo.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-swegon-casa/issues).
