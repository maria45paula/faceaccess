const router = require('express').Router();
const db = require('../db');

/**
 * Qué tan parecido tiene que ser un rostro para dejarlo pasar.
 * Si el número es más bajo, es más exigente; si es más alto, deja pasar a más gente.
 * 0.6 es el valor que se suele usar con face-api, pero se puede ir probando.
 */
const UMBRAL = 0.6;


/**
 * Mide que tan diferentes son dos rostros comparando sus descriptores 
 * Entre más pequeño sea el resultado, más se parecen
 * 
 * @param {number[]} a descriptor del primer rostro
 * @param {number[]} b descriptor del segundo rostro
 * @return {number} que tan diferentes son los dos rostros
 */
function distancia(a, b) {
  let suma = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    suma += d * d;
  }
  return Math.sqrt(suma);
}


/**
 * Revisa que el descritor del rostro venga bien, es decir
 * que sea una lista de 128 numeros
 * 
 * @param {*} d lo que se quiere revisar
 * @return {boolean} true si viene bien, false si no
 */
function descriptorValido(d) {
  return Array.isArray(d) && d.length === 128 &&
         d.every(n => typeof n === 'number' && Number.isFinite(n));
}


/**
 * Ruta para dejar entrar a alguien con el reconocimiento de su rostro.
 * Recibe el rostro que capto la camara y lo compara con los de los
 * estudiantes registrados para ver cual se les parece mas. si se parece
 * lo suficiente lo deja pasar y si no, lo rechaza.
 * Todos los intentos se guardan en el historial, incluso los rechazados.
 * 
 * @param {number[]} req.body.descriptor rostro captado por la camara
 * @return {object} json con el resultado ('permitido' o 'denegado') y 
 *                  el nombre del estudiante, o null si nlo reconocio
 */
router.post('/verificar', async (req, res) => {
  const { descriptor } = req.body || {};
  if (!descriptorValido(descriptor)) {
    return res.status(400).json({ error: 'No se recibió un rostro válido' });
  }

  try {
    // Solo estudiantes activos que tengan descriptor guardado
    const [filas] = await db.query(
      `SELECT e.id, e.nombre, r.descriptor
       FROM rostros r JOIN estudiantes e ON e.id = r.estudiante_id
       WHERE r.descriptor IS NOT NULL AND e.activo = TRUE`);

    // Se busca el rostro registrado más parecido
    let mejor = null;
    let mejorDistancia = Infinity;
    for (const fila of filas) {
      let guardado;
      try { guardado = JSON.parse(fila.descriptor); } catch (e) { continue; }
      if (!descriptorValido(guardado)) continue;
      const d = distancia(descriptor, guardado);
      if (d < mejorDistancia) { mejorDistancia = d; mejor = fila; }
    }

    const permitido = mejor !== null && mejorDistancia < UMBRAL;
    const resultado = permitido ? 'permitido' : 'denegado';
    const estudianteId = permitido ? mejor.id : null;   // NULL si no se reconoció

    // Sirve para ajustar el umbral mientras prueban
    console.log('Verificación:', resultado, '| distancia:', mejorDistancia.toFixed(3));

    // SCRUM-18: guardar el intento (también los denegados)
    try {
      await db.query(
        'INSERT INTO ingresos (estudiante_id, metodo, resultado) VALUES (?, ?, ?)',
        [estudianteId, 'rostro', resultado]);
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'No se pudo guardar el intento. Intente de nuevo' });
    }

    res.json({ resultado, nombre: permitido ? mejor.nombre : null });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error del servidor' });
  }
});


/**
 * Guarda el intento de ingreso en el historial y le responde a quien lo intento.
 * se usa cuando entran con QR o con el documento. Si no se encontro 
 * al estudiante, el intento queda guardado como rechazado.
 * 
 * @param {object} res respuesta que se le envia al usuario
 * @param {object|null} estudainte estudiante encontrado, o null si no existe
 * @param {string} metodo forma en que intento entrar ('qr' o 'documento')
 */
async function responderIntento(res, estudiante, metodo) {
  const permitido = estudiante !== null;
  const resultado = permitido ? 'permitido' : 'denegado';
  try {
    await db.query(
      'INSERT INTO ingresos (estudiante_id, metodo, resultado) VALUES (?, ?, ?)',
      [permitido ? estudiante.id : null, metodo, resultado]);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'No se pudo guardar el intento. Intente de nuevo' });
  }
  res.json({ resultado, nombre: permitido ? estudiante.nombre : null });
}
router.post('/qr', async (req, res) => {
  const { codigo } = req.body || {};
  if (typeof codigo !== 'string' || !codigo.trim() || codigo.length > 100) {
    return res.status(400).json({ error: 'No se recibió un código QR válido' });
  }
  try {
    const [filas] = await db.query(
      'SELECT id, nombre FROM estudiantes WHERE codigo_qr = ? AND activo = TRUE', [codigo.trim()]);
    await responderIntento(res, filas[0] || null, 'qr');
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error del servidor' });
  }
});
  

/**
 * Ruta para dejar entrar a alguien con su codigo QR.
 * Busca si hay un estudiante activo con ese codigo y guarda el intento.
 * 
 * @param {string} req.body.codigo codigo que se leyo del QR
 * @return {object} json con el resultado ('permitido' o 'denegado') y
 *                  el nombre del estudiante, o null si no lo encontro.
 */  
router.post('/documento', async (req, res) => {
  const { documento } = req.body || {};
  // la columna "documento" es VARCHAR(20)
  if (typeof documento !== 'string' || !documento.trim() || documento.trim().length > 20) {
    return res.status(400).json({ error: 'No se recibió un número de documento válido' });
  }
  try {
    const [filas] = await db.query(
      'SELECT id, nombre FROM estudiantes WHERE documento = ? AND activo = TRUE', [documento.trim()]);
    await responderIntento(res, filas[0] || null, 'documento');
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

module.exports = router;
