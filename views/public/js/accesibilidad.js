/**
 * Agrega a cada pagina una barra con dos botones de accesibilidad:
 * "Texto grande" y "Alto contraste". Lo que elija la persona se guarda
 * en el navegador para que se mantenga al cambiar la pagina. 
 */
(function () {
  const raiz = document.documentElement;

  //Nombres con los que se guarda cada opcion del navegador
  const TEXTO = 'fa_texto_grande';
  const CONTRASTE = 'fa_alto_contraste';

  
  /**
   * Mira si una opcion quedo activada la ultima vez que se uso.
   * localStorage puede estar bloqueadi (modo privado): en ese caso el modo vale
   * solo en pantalla.
   * 
   * @param {string} clave nombre con el que se guarda la opcion.
   * @return {boolean} true si estaba activada, false si no (o si no se pudo leer).
   */
  function leer(clave) { try { return localStorage.getItem(clave) === '1'; } catch (e) { return false; } }


  /**
   * Guarda en el navegador si una opcion quedo activada o no.
   * 
   * @param {string} clave nombre con el que se guarda la opcion.
   * @return {boolean} true si la opcion quedo activada, false si se apago.
   */
  */
  function guardar(clave, activo) { try { localStorage.setItem(clave, activo ? '1' : '0'); } catch (e) { /* sin guardar */ } }

  // Se aplica antes de que cargue el resto de la página, así no se ve un parpadeo
  raiz.classList.toggle('texto-grande', leer(TEXTO));
  raiz.classList.toggle('alto-contraste', leer(CONTRASTE));


  /**
   * Crea un boton que se enciende y se apaga. Al hacer clic activa o
   * quita la opcion en la pagina y la guarda para la proxima vez.
   * El estado se anuncia con aria-pressed y tambien se ve con una marca
   * 
   * @param {string} etiqueta texto que se muestra en el boton.
   * @param {string} clase clase de CSS que se activa o se quita de la pagina.
   * @param {string} clave nombre con el que se guarda la opcion en el navegador
   * @return {HTMLButtonElement} el boton ya listo patra agregar a la pagina
   */
  function crearInterruptor(etiqueta, clase, clave) {
    const boton = document.createElement('button');
    boton.type = 'button';

    function pintar() {
      const activo = raiz.classList.contains(clase);
      boton.setAttribute('aria-pressed', String(activo));
      boton.replaceChildren();
      if (activo) {
        const marca = document.createElement('span');
        marca.setAttribute('aria-hidden', 'true');   // el lector de pantalla ya dice "presionado"
        marca.textContent = '✔ ';
        boton.append(marca);
      }
      boton.append(etiqueta);
    }

    boton.addEventListener('click', () => {
      const activo = raiz.classList.toggle(clase);
      guardar(clave, activo);
      pintar();
    });
    pintar();
    return boton;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const barra = document.createElement('div');
    barra.className = 'fa-barra';
    barra.setAttribute('role', 'group');
    barra.setAttribute('aria-label', 'Opciones de accesibilidad');
    barra.append(
      crearInterruptor('Texto grande', 'texto-grande', TEXTO),
      crearInterruptor('Alto contraste', 'alto-contraste', CONTRASTE)
    );
    document.body.prepend(barra);
  });
})();