🏎️ Solana AutoHub: Decentralized Workshop & Parts
Solana AutoHub es una plataforma Web3 diseñada para talleres mecánicos. Permite gestionar un inventario de piezas de carros directamente en la blockchain de Solana, utilizando Program Derived Addresses (PDAs) para garantizar que cada pieza sea única, rastreable y segura.

✨ Características Principales
Inventario basado en PDAs: Las piezas no se guardan con IDs aleatorios, sino con direcciones derivadas de: ["part", seller_pubkey, part_id].

Transacciones Seguras: Pagos directos en SOL entre comprador y vendedor sin intermediarios.

Gestión de Renta (Delete Part): El taller puede eliminar registros obsoletos y recuperar el depósito de SOL (renta) de la cuenta en la red.

Seguridad por Diseño: Solo el dueño original (vendedor) tiene el permiso para eliminar o modificar una pieza listada.

🛠️ Arquitectura de Seeds (PDAs)
Para evitar colisiones y asegurar el acceso, cada pieza se localiza mediante la siguiente estructura de semillas:
Semilla,Tipo,Descripción
"""part""",Cadena Estática,Identificador del tipo de cuenta.
seller_pubkey,PublicKey,La billetera del taller/vendedor que crea la pieza.
part_id,String,Un ID único (SKU o Número de Serie) definido por el usuario.
🚀 Instalación y Configuración
1. Requisitos Previos
Rust & Solana CLI

Anchor Framework

Node.js & Yarn/NPM

2. Configuración del Proyecto
3. # Clonar el repositorio
git clone https://github.com/tu-usuario/solana-autohub.git
cd solana-autohub

# Instalar dependencias
yarn install

# Sincronizar el Program ID
anchor keys list
# Copia el ID y actualízalo en Anchor.toml y lib.rs

3. Despliegue y Pruebas
4. # Compilar el programa
anchor build

# Ejecutar los tests (Listar, Comprar y Delete Part)
anchor test

📖 Funciones del Smart Contract
list_part
Crea una nueva cuenta de pieza en la blockchain. Requiere un part_id único, marca, modelo y precio.

buy_part
Transfiere el costo de la pieza al vendedor y marca el estado is_sold como verdadero.

delete_part
Cierra la cuenta de la pieza. Solo puede ser ejecutada por el vendedor. Al cerrarse, los Lamports bloqueados por la renta de la cuenta son devueltos automáticamente a la billetera del vendedor.

📂 Estructura del Código
/programs/solana_autohub/src/lib.rs: Lógica principal en Rust/Anchor.

/tests/solana_autohub.ts: Pruebas de integración que validan el flujo de semillas.

/app/: (Opcional) Frontend para conectar con la billetera Phantom.

🛡️ Seguridad
El programa incluye validaciones has_one = seller y seeds en el contexto de DeletePart. Esto garantiza que un tercero no pueda cerrar las cuentas de inventario de otro taller.

📄 Licencia
Distribuido bajo la licencia MIT.
