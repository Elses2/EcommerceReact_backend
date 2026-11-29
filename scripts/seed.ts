// Seed idempotente (task 2.5): SQLite — re-ejecutable sin duplicar filas.
// Crea el esquema (bootstrap en database.ts) y puebla 4 categorías + 88 productos
// con imagen en Cloudinary. Cada producto pertenece a UNA sola categoría
// (la tabla product_categories sigue siendo N:M, pero el seed no asocia más de una).
import bcrypt from "bcryptjs";
import db from "../src/config/database.js";
import { productRepository } from "../src/repositories/product.repository.js";

// El cloud name no es secreto (aparece en toda URL pública). Se puede
// sobreescribir por entorno si el proyecto cambia de cuenta de Cloudinary.
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME?.trim() || "dfaeoio8q";

/**
 * Arma la URL pública de una imagen ya subida a Cloudinary.
 *
 * Sin extensión + `f_auto,q_auto`: Cloudinary entrega WebP/AVIF según el
 * navegador, así que da igual que el original sea .jpg o .jpeg. `w_600`
 * limita el ancho (las fotos originales pesan mucho más de lo que muestra la UI).
 * Si el archivo no existe en Cloudinary responde 404 y el `onerror` del
 * template cae al fallback (spec §2.3).
 *
 * @param {string} publicId - Nombre del archivo en Cloudinary, sin extensión.
 * @returns {string} URL https lista para guardar en `products.image_url`.
 */
function imageUrl(publicId: string): string {
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/f_auto,q_auto,w_600/${encodeURIComponent(publicId)}`;
}

// [nombre, public_id de la imagen, precio, stock, descripción]
type ProductRow = [string, string, number, number, string];

const catalog: Array<{
  category: { name: string; description: string };
  products: ProductRow[];
}> = [
  {
    category: {
      name: "Tecnología",
      description: "Periféricos, audio, almacenamiento y accesorios tech",
    },
    products: [
      ["Teclado Mecánico", "teclado-mecanico", 89.99, 10, "Teclado mecánico RGB con switches azules"],
      ["Mouse Inalámbrico", "mouse-inalambrico", 24.9, 40, "Mouse inalámbrico ergonómico de 1600 DPI"],
      ["Monitor 24 Pulgadas", "monitor-24-pulgadas", 199.0, 7, "Monitor Full HD de 24 pulgadas y 144Hz"],
      ["Parlante Bluetooth", "parlante-bluetooth", 39.9, 30, "Parlante portátil resistente al agua con 12 horas de batería"],
      ["Cargador USB-C", "cargador-usb-c", 19.9, 60, "Cargador de pared USB-C de carga rápida 30W"],
      ["Webcam Full HD", "webcam-full-hd", 44.5, 18, "Webcam 1080p con micrófono integrado"],
      ["Disco Externo 1TB", "disco-externo-1tb", 64.9, 15, "Disco duro externo portátil USB 3.0 de 1TB"],
      ["Pendrive 64GB", "pendrive-64-gb", 11.9, 80, "Memoria USB 3.0 de 64GB"],
      ["Hub USB", "hub-usb", 22.5, 35, "Hub USB de 4 puertos con carcasa de aluminio"],
      ["Soporte para Notebook", "soporte-para-netbook", 27.9, 22, "Soporte ajustable de aluminio para notebook"],
      ["Mousepad XL", "mousepad-xl", 15.9, 50, "Mousepad extendido antideslizante 80x30 cm"],
      ["Micrófono USB", "microfono-usb", 59.9, 12, "Micrófono de condensador USB para streaming y podcasts"],
      ["Power Bank", "power-bank", 29.9, 45, "Batería externa de 10000 mAh con dos salidas USB"],
      ["Smartwatch", "smartwatch", 79.9, 14, "Reloj inteligente con monitor de actividad y notificaciones"],
      ["Tablet 10 Pulgadas", "tablet-10-pulgadas", 189.0, 8, "Tablet de 10 pulgadas con 64GB de almacenamiento"],
      ["Router WiFi", "router-wifi", 49.9, 20, "Router WiFi de doble banda para todo el hogar"],
      ["Cable HDMI", "cable-hdmi", 9.9, 100, "Cable HDMI 2.0 de 2 metros compatible con 4K"],
      ["Control de Videojuegos", "control-de-videojuegos", 34.9, 0, "Control inalámbrico compatible con PC y consolas"],
      ["Teclado Inalámbrico Compacto", "teclado-inalambrico-compacto", 39.9, 25, "Teclado compacto inalámbrico, ideal para escritorio reducido"],
      ["Barra de Sonido", "barra-de-sonido", 99.9, 9, "Barra de sonido 2.1 con subwoofer y Bluetooth"],
      ["Cámara de Seguridad", "camara-de-seguridad", 54.9, 16, "Cámara WiFi 1080p con visión nocturna"],
      ["Aro de Luz", "aro-de-luz", 25.9, 28, "Aro de luz LED regulable con trípode"],
      ["Cargador Inalámbrico", "cargador-inalambrico", 24.9, 33, "Base de carga inalámbrica Qi de 15W"],
      ["Funda para Notebook", "funda-para-netbook", 18.9, 40, "Funda acolchada resistente al agua para notebook de 15 pulgadas"],
    ],
  },
  {
    category: {
      name: "Hogar",
      description: "Cocina, decoración y organización para tu casa",
    },
    products: [
      ["Almohadón Decorativo", "almohadon-decorativo", 14.9, 40, "Almohadón decorativo de 45x45 cm con funda lavable"],
      ["Cafetera Italiana", "cafetera-italiana", 21.9, 25, "Cafetera italiana de aluminio para 6 tazas"],
      ["Caja Organizadora", "caja-organizadora", 12.5, 55, "Caja organizadora apilable con tapa"],
      ["Cesto de Mimbre", "cesto-de-mimbre", 24.0, 18, "Cesto de mimbre tejido para ropa o almacenamiento"],
      ["Espejo Redondo", "espejo-redondo", 45.0, 11, "Espejo redondo de pared con marco metálico"],
      ["Florero de Vidrio", "florero-de-vidrio", 16.9, 30, "Florero de vidrio transparente de 25 cm"],
      ["Frasco de Vidrio Hermético", "frasco-de-vidrio-hermetico", 8.9, 70, "Frasco de vidrio con cierre hermético de 1 litro"],
      ["Hervidor Eléctrico", "hervidor-electrico", 32.9, 20, "Hervidor eléctrico de 1,7 litros con corte automático"],
      ["Juego de Tazas", "juego-de-tazas", 19.9, 35, "Juego de 6 tazas de cerámica de 300 ml"],
      ["Lámpara de Escritorio", "lampara-de-escritorio", 26.9, 24, "Lámpara LED de escritorio con brazo flexible y tres intensidades"],
      ["Manta de Algodón", "manta-de-algodon", 28.5, 22, "Manta de algodón suave de 150x200 cm"],
      ["Olla de Acero Inoxidable", "olla-de-acero-inoxidable", 42.9, 14, "Olla de acero inoxidable de 5 litros con tapa de vidrio"],
      ["Organizador de Escritorio", "organizador-de-escritorio", 17.9, 38, "Organizador de escritorio con compartimentos para útiles"],
      ["Platos de Cerámica", "platos-de-ceramica", 34.9, 0, "Set de 6 platos de cerámica esmaltada"],
      ["Reloj de Pared", "reloj-de-pared", 23.9, 26, "Reloj de pared silencioso de 30 cm"],
      ["Sartén Antiadherente", "sarten-antiadherente", 22.9, 32, "Sartén antiadherente de 28 cm apta para todo tipo de cocina"],
      ["Set de Cubiertos", "set-de-cubiertos", 29.9, 27, "Set de 24 piezas de cubiertos de acero inoxidable"],
      ["Set de Cuchillos", "set-de-cuchillos", 36.9, 17, "Set de 5 cuchillos de cocina con soporte"],
      ["Tabla de Cortar de Madera", "tabla-de-cortar-de-madera", 15.5, 45, "Tabla de cortar de bambú de 38x28 cm"],
      ["Vela Aromática", "vela-aromatica", 9.9, 60, "Vela aromática de soja con aroma a vainilla"],
    ],
  },
  {
    category: {
      name: "Moda",
      description: "Ropa, calzado y accesorios para todos los días",
    },
    products: [
      ["Billetera de Cuero", "billetera-de-cuero", 27.9, 30, "Billetera de cuero genuino con ocho ranuras para tarjetas"],
      ["Bolso de Mano", "bolso-de-mano", 49.9, 15, "Bolso de mano de cuero ecológico con cierre"],
      ["Botas de Cuero", "botas-de-cuero", 89.9, 9, "Botas de cuero con suela de goma antideslizante"],
      ["Bufanda de Lana", "bufanda-de-lana", 16.9, 35, "Bufanda de lana tejida, suave y abrigada"],
      ["Buzo con Capucha", "buzo-con-capucha", 39.9, 28, "Buzo de algodón con capucha y bolsillo canguro"],
      ["Camisa de Jean", "camisa-de-jean", 34.9, 21, "Camisa de jean de manga larga y corte regular"],
      ["Campera de Jean", "campera-de-jean", 59.9, 12, "Campera de jean clásica con botones metálicos"],
      ["Cinturón de Cuero", "cinturon-de-cuero", 19.9, 40, "Cinturón de cuero con hebilla metálica"],
      ["Gorra Negra", "gorra-negra", 12.9, 55, "Gorra negra de algodón con visera curva y ajuste trasero"],
      ["Gorro de Lana", "gorro-de-lana", 11.5, 0, "Gorro de lana tejido con interior polar"],
      ["Jean Clásico", "jean-clasico", 44.9, 33, "Jean de corte recto en denim azul"],
      ["Lentes de Sol", "lentes-de-sol", 24.9, 36, "Lentes de sol con protección UV400"],
      ["Mochila Urbana", "mochila-urbana", 38.9, 19, "Mochila urbana con compartimento acolchado para notebook"],
      ["Reloj Analógico", "reloj-analogico", 54.9, 13, "Reloj analógico con malla de acero y resistencia al agua"],
      ["Reloj Digital", "reloj-digital", 29.9, 24, "Reloj digital con cronómetro, alarma y luz"],
      ["Remera Básica Blanca", "remera-basica-blanca", 12.9, 70, "Remera básica de algodón blanca de cuello redondo"],
      ["Remera Estampada", "remera-estampada", 15.9, 48, "Remera de algodón con estampa gráfica"],
      ["Riñonera", "rinonera", 14.9, 29, "Riñonera con dos compartimentos y correa ajustable"],
      ["Zapatillas Blancas", "zapatillas-blancas", 64.9, 16, "Zapatillas blancas de estilo clásico"],
      ["Zapatillas Urbanas", "zapatillas-urbanas", 69.9, 14, "Zapatillas urbanas livianas y cómodas para uso diario"],
    ],
  },
  {
    category: {
      name: "Deportes",
      description: "Equipamiento para entrenar y practicar tu deporte",
    },
    products: [
      ["Banda Elástica", "banda-elastica", 9.9, 80, "Banda elástica de resistencia media para entrenamiento"],
      ["Barra de Dominadas", "barra-de-dominadas", 29.9, 14, "Barra de dominadas para puerta, sin tornillos"],
      ["Botella Deportiva", "botella-deportiva", 10.9, 65, "Botella deportiva de 750 ml libre de BPA"],
      ["Casco de Ciclismo", "casco-de-ciclismo", 34.9, 17, "Casco de ciclismo liviano con ventilación y ajuste regulable"],
      ["Colchoneta de Yoga", "colchoneta-de-yoga", 19.9, 38, "Colchoneta de yoga antideslizante de 6 mm"],
      ["Gafas de Natación", "gafas-de-natacion", 12.9, 42, "Gafas de natación antiempañantes con protección UV"],
      ["Gorra de Natación", "gorra-de-natacion", 6.9, 60, "Gorra de natación de silicona"],
      ["Guantes de Boxeo", "guantes-de-boxeo", 32.9, 15, "Guantes de boxeo de 12 oz con cierre de velcro"],
      ["Guantes de Gimnasio", "guantes-de-gimnasio", 14.9, 34, "Guantes de gimnasio con protección de palma y muñequera"],
      ["Mancuernas 5kg", "mancuernas-5kg", 24.9, 26, "Par de mancuernas de 5 kg recubiertas en vinilo"],
      ["Muñequeras", "muñequeras", 7.9, 50, "Par de muñequeras elásticas de algodón"],
      ["Paleta de Pádel", "paleta-de-padel", 74.9, 10, "Paleta de pádel de fibra de carbono con forma de lágrima"],
      ["Pelota de Fútbol", "pelota-de-futbol", 22.9, 37, "Pelota de fútbol número 5 de PU cosida"],
      ["Pelota de Pilates", "pelota-de-pilates", 16.9, 23, "Pelota de pilates de 65 cm con inflador"],
      ["Pelota de Rugby", "pelota-de-rugby", 25.9, 0, "Pelota de rugby oficial número 5"],
      ["Pelota de Vóley", "pelota-de-voley", 21.9, 31, "Pelota de vóley de cuero sintético para entrenamiento"],
      ["Pelotas de Tenis", "pelotas-de-tenis", 8.9, 44, "Tubo de 3 pelotas de tenis presurizadas"],
      ["Pesa Rusa", "pesa-rusa", 27.9, 19, "Pesa rusa de hierro fundido de 8 kg"],
      ["Raqueta de Tenis", "raqueta-de-tenis", 49.9, 12, "Raqueta de tenis de grafito con funda incluida"],
      ["Rodillera", "rodillera", 13.9, 32, "Rodillera elástica con soporte para la articulación"],
      ["Rueda Abdominal", "rueda-abdominal", 15.9, 27, "Rueda abdominal con mango antideslizante y rodillera"],
      ["Shaker Proteico", "shaker-proteico", 8.5, 58, "Shaker de 600 ml con mezclador de acero"],
      ["Soga de Saltar", "soga-de-saltar", 7.9, 46, "Soga de saltar regulable con rodamientos"],
      ["Tobillera", "tobillera", 11.9, 29, "Tobillera elástica de compresión"],
    ],
  },
];

// Restos del seed anterior (spec §12 antes de este cambio). Las categorías se
// borran siempre (los joins caen por ON DELETE CASCADE); los productos solo si
// ninguna orden los referencia (order_items.product_id es ON DELETE RESTRICT).
// "Teclado Mecánico" no está acá: existe en el seed nuevo y se actualiza.
const LEGACY_CATEGORIES = ["Periféricos", "Monitores", "Audio"];
const LEGACY_PRODUCTS = ["Mouse Gamer", 'Monitor 24"', "Headset"];

function seed(): void {
  // Upsert por nombre (UNIQUE idx_products_name / idx_categories_name):
  // re-ejecutar no duplica y además completa image_url en filas que ya existían.
  // El stock NO se pisa en el UPDATE: si hubo compras, el seed no lo resetea.
  const upsertCategory = db.prepare(
    `INSERT INTO categories (name, description) VALUES (?, ?)
     ON CONFLICT(name) DO UPDATE SET description = excluded.description`,
  );
  const upsertProduct = db.prepare(
    `INSERT INTO products (name, description, image_url, stock, price) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(name) DO UPDATE SET
       description = excluded.description,
       image_url = excluded.image_url,
       price = excluded.price`,
  );
  const insertJoin = db.prepare(
    "INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES (?, ?)",
  );
  const selectCategoryId = db.prepare(
    "SELECT id FROM categories WHERE name = ?",
  );
  const selectProductId = db.prepare("SELECT id FROM products WHERE name = ?");
  const deleteCategory = db.prepare("DELETE FROM categories WHERE name = ?");
  const deleteLegacyProduct = db.prepare(
    `DELETE FROM products
     WHERE name = ?
       AND id NOT IN (SELECT product_id FROM order_items)`,
  );

  db.transaction(() => {
    for (const name of LEGACY_CATEGORIES) deleteCategory.run(name);
    for (const name of LEGACY_PRODUCTS) {
      const { changes } = deleteLegacyProduct.run(name);
      if (changes === 0 && selectProductId.get(name)) {
        console.warn(
          `[seed] "${name}" (seed viejo) tiene órdenes asociadas: no se borra`,
        );
      }
    }

    for (const { category, products } of catalog) {
      upsertCategory.run(category.name, category.description);
      const categoryRow = selectCategoryId.get(category.name) as
        | { id: number }
        | undefined;
      if (!categoryRow) continue;

      for (const [name, publicId, price, stock, description] of products) {
        upsertProduct.run(name, description, imageUrl(publicId), stock, price);
        const productRow = selectProductId.get(name) as
          | { id: number }
          | undefined;
        if (productRow) insertJoin.run(productRow.id, categoryRow.id);
      }
    }
  })();

  // Admin por entorno (spec §23.6): nunca se commitea una contraseña por
  // defecto (el repo es público, §21.4). Si faltan las variables, se omite.
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const hash = bcrypt.hashSync(adminPassword, 12);
    db.prepare(
      "INSERT OR IGNORE INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
    ).run("Admin", adminEmail, hash);
    console.log(`Admin seedeado: ${adminEmail}`);
  } else {
    console.warn(
      "[seed] SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD no definidos: se omite el admin (spec §23.6)",
    );
  }

  const counts = {
    products: (
      db.prepare("SELECT COUNT(*) AS n FROM products").get() as { n: number }
    ).n,
    categories: (
      db.prepare("SELECT COUNT(*) AS n FROM categories").get() as { n: number }
    ).n,
    joins: (
      db.prepare("SELECT COUNT(*) AS n FROM product_categories").get() as {
        n: number;
      }
    ).n,
  };
  console.log(
    `Seed OK: ${counts.products} productos, ${counts.categories} categorías, ${counts.joins} joins N:M`,
  );
  console.log(
    `Verificación servicio: ${productRepository.list().length} productos accesibles`,
  );
}

seed();
