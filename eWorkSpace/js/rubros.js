const RUBROS = {
  tienda: { icon: '🛒', label: 'Tienda', kind: 'producto', subs: {
    abarrotes: 'Abarrotes', verduleria: 'Frutas y verduras', carniceria: 'Carnicería', panaderia: 'Panadería',
    papeleria: 'Papelería', ferreteria: 'Ferretería', farmacia: 'Farmacia', ropa: 'Ropa y calzado',
    tecnologia: 'Tecnología', miscelanea: 'Miscelánea', otra: 'Otra tienda' } },
  barberia: { icon: '💈', label: 'Barbería', kind: 'servicio' },
  salon: { icon: '💇', label: 'Salón de belleza', kind: 'servicio' },
  restaurante: { icon: '🍽️', label: 'Restaurante / fonda', kind: 'producto' },
  cafeteria: { icon: '☕', label: 'Cafetería', kind: 'producto' },
  taller: { icon: '🔧', label: 'Taller mecánico', kind: 'servicio' },
  lavanderia: { icon: '🧺', label: 'Lavandería', kind: 'servicio' },
  veterinaria: { icon: '🐾', label: 'Veterinaria', kind: 'servicio' },
  gimnasio: { icon: '🏋️', label: 'Gimnasio', kind: 'servicio' },
  otro: { icon: '🏪', label: 'Otro negocio', kind: 'producto' }
};
// [nombre, unidad, precio]
const PRESETS = {
  abarrotes: [['Azúcar','kg',28],['Arroz','kg',32],['Frijol','kg',45],['Lenteja','kg',40],['Harina de trigo','kg',24],['Sal','kg',15],['Maíz','kg',20],['Aceite 1 L','pza',45],['Huevo','kg',48],['Leche 1 L','pza',27],['Atún en lata','pza',22],['Refresco 600 ml','pza',20],['Pan de caja','pza',48],['Papel higiénico','pza',9]],
  verduleria: [['Jitomate','kg',28],['Cebolla','kg',24],['Papa','kg',30],['Limón','kg',35],['Plátano','kg',22],['Manzana','kg',45]],
  carniceria: [['Pollo entero','kg',75],['Bistec de res','kg',190],['Carne molida','kg',150],['Chorizo','kg',120]],
  barberia: [['Corte clásico','srv',150],['Corte + barba','srv',220],['Barba','srv',100],['Corte infantil','srv',120],['Cejas','srv',50]],
  salon: [['Corte dama','srv',200],['Tinte','srv',650],['Peinado','srv',300],['Manicure','srv',180],['Alaciado','srv',900]],
  cafeteria: [['Café americano','pza',38],['Capuchino','pza',55],['Latte','pza',58],['Pan dulce','pza',22],['Frappé','pza',70]],
  taller: [['Afinación','srv',900],['Cambio de aceite','srv',450],['Cambio de frenos','srv',1200],['Diagnóstico','srv',300]]
};

/* Categorías predeterminadas (lista desplegable del formulario de producto) */
const CATS = {
  general: ['Bebidas', 'Botanas y snacks', 'Abarrotes', 'Lácteos', 'Carnes y embutidos', 'Frutas y verduras', 'Panadería', 'Dulces y chocolates', 'Limpieza', 'Higiene personal', 'Mascotas', 'Papelería', 'Otros'],
  abarrotes: ['Bebidas', 'Botanas y snacks', 'Granos y semillas', 'Enlatados', 'Aceites y condimentos', 'Lácteos', 'Huevo', 'Pan y galletas', 'Dulces y chocolates', 'Limpieza', 'Higiene personal', 'Cigarros', 'Mascotas', 'Otros'],
  verduleria: ['Frutas', 'Verduras', 'Hierbas y chiles', 'Tubérculos', 'Frutos secos', 'Otros'],
  carniceria: ['Res', 'Cerdo', 'Pollo', 'Embutidos', 'Pescados y mariscos', 'Otros'],
  panaderia: ['Pan dulce', 'Pan blanco', 'Pasteles', 'Galletas', 'Bebidas', 'Otros'],
  papeleria: ['Cuadernos', 'Escritura', 'Papel', 'Arte y manualidades', 'Oficina', 'Mochilas', 'Copias e impresiones', 'Otros'],
  ferreteria: ['Herramientas', 'Tornillería', 'Plomería', 'Electricidad', 'Pinturas', 'Construcción', 'Seguridad', 'Jardinería', 'Otros'],
  farmacia: ['Analgésicos', 'Antibióticos', 'Vitaminas', 'Cuidado personal', 'Primeros auxilios', 'Bebé', 'Genéricos', 'Otros'],
  ropa: ['Camisas y playeras', 'Pantalones', 'Calzado', 'Ropa interior', 'Accesorios', 'Infantil', 'Deportiva', 'Otros'],
  tecnologia: ['Celulares', 'Accesorios', 'Cargadores y cables', 'Audio', 'Computación', 'Almacenamiento', 'Videojuegos', 'Refacciones', 'Otros'],
  miscelanea: ['Bebidas', 'Botanas y snacks', 'Abarrotes', 'Dulces', 'Lácteos', 'Limpieza', 'Recargas', 'Otros'],
  barberia: ['Cortes', 'Barba', 'Cejas', 'Tratamientos', 'Productos', 'Otros'],
  salon: ['Cortes', 'Color', 'Peinados', 'Uñas', 'Tratamientos', 'Productos', 'Otros'],
  restaurante: ['Desayunos', 'Entradas', 'Platillos fuertes', 'Antojitos', 'Postres', 'Bebidas', 'Extras', 'Otros'],
  cafeteria: ['Café caliente', 'Café frío', 'Té y chocolate', 'Bebidas', 'Pan y repostería', 'Alimentos', 'Postres', 'Otros'],
  taller: ['Mantenimiento', 'Motor', 'Frenos', 'Suspensión', 'Eléctrico', 'Aceites y lubricantes', 'Refacciones', 'Diagnóstico', 'Otros'],
  lavanderia: ['Lavado', 'Planchado', 'Tintorería', 'Edredones y cobijas', 'Otros'],
  veterinaria: ['Consultas', 'Vacunas', 'Medicamentos', 'Estética', 'Alimento', 'Accesorios', 'Otros'],
  gimnasio: ['Membresías', 'Clases', 'Entrenamiento personal', 'Suplementos', 'Bebidas', 'Otros']
};

/* Marcas sugeridas (el usuario también puede escribir cualquiera) */
const BRANDS = {
  general: ['Coca-Cola', 'Pepsi', 'Sabritas', 'Barcel', 'Bimbo', 'Marinela', 'Gamesa', 'Lala', 'Alpura', 'Nestlé', 'Jumex', 'Del Valle', 'Bonafont', 'Ciel', 'Boing', 'Red Bull', 'Herdez', 'La Costeña', 'Knorr', 'Maruchan', 'Ricolino', 'Hershey\'s', 'Kellogg\'s', 'Colgate', 'Palmolive', 'Dove', 'Fabuloso', 'Ariel', 'Downy', 'Great Value', 'Sin marca'],
  tecnologia: ['Apple', 'Samsung', 'Xiaomi', 'Motorola', 'Huawei', 'Honor', 'Realme', 'HP', 'Dell', 'Lenovo', 'Acer', 'Asus', 'Logitech', 'JBL', 'Sony', 'Kingston', 'SanDisk', 'Anker', 'Sin marca'],
  ferreteria: ['Truper', 'Urrea', 'Pretul', 'Surtek', 'Comex', 'Sayer', 'Bosch', 'DeWalt', 'Makita', 'Stanley', 'Sin marca'],
  farmacia: ['Bayer', 'Genomma Lab', 'Pfizer', 'Sanofi', 'Similares', 'Liomont', 'Collins', 'Sin marca'],
  ropa: ['Nike', 'Adidas', 'Puma', 'Levi\'s', 'Skechers', 'Flexi', 'Andrea', 'Sin marca'],
  papeleria: ['Pelikan', 'Scribe', 'Norma', 'BIC', 'Bic', 'Faber-Castell', 'Pritt', 'Kores', 'Sin marca'],
  barberia: ['Layrite', 'Reuzel', 'American Crew', 'Suavecito', 'Murray\'s', 'Wahl', 'Andis', 'Sin marca'],
  salon: ['L\'Oréal', 'Wella', 'Schwarzkopf', 'Pantene', 'Tresemmé', 'OPI', 'Sin marca'],
  cafeteria: ['Nescafé', 'Lavazza', 'Starbucks', 'Lipton', 'Hershey\'s', 'Lala', 'Sin marca'],
  taller: ['Bosch', 'Mobil', 'Castrol', 'Valvoline', 'Motorcraft', 'Gonher', 'NGK', 'Sin marca']
};
BRANDS.papeleria = [...new Set(BRANDS.papeleria)].filter(x => x !== 'Bic');
