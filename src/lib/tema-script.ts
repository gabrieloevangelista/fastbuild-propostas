export const CHAVE_TEMA = "fb_tema";

// Preferência deste navegador. O layout aplica antes da página aparecer, para não piscar.
export const SCRIPT_TEMA = `try{if(localStorage.getItem("${CHAVE_TEMA}")==="escuro")document.documentElement.dataset.tema="escuro"}catch(e){}`;
