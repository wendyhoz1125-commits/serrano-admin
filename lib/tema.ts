export const CLAVE_TEMA = "serrano:tema"

/** Script que corre antes de pintar la página para que no parpadee el tema. */
export const scriptTema = `try{if(localStorage.getItem("${CLAVE_TEMA}")==="oscuro")document.documentElement.classList.add("dark")}catch(e){}`
