/* =====================================================
   DADI E GLORIA
   Idea di base:
   1. i DATI stanno in variabili (lo "stato" della partita)
   2. le funzioni "mostra..." disegnano la pagina partendo dai dati
   3. quando l'utente clicca: cambio i dati, salvo, ridisegno
   ===================================================== */


/* ---------- 1. ELEMENTI DELLA PAGINA ---------- */

const pulsantiDadi = document.querySelectorAll(".tipi-dadi button");
const listaChiTira = document.querySelector("#chi-tira");
const numeroDado = document.querySelector("#numero-dado");
const pulsanteTira = document.querySelector("#pulsante-tira");
const pulsanteAggiungiPunti = document.querySelector("#aggiungi-punti");
const pulsanteNuovaPartita = document.querySelector("#nuova-partita");
const formGiocatore = document.querySelector("#form-giocatore");
const inputNome = document.querySelector("#nome-giocatore");
const boxCategorie = document.querySelector("#categorie-avatar");
const boxAvatar = document.querySelector("#avatar-disponibili");
const listaGiocatori = document.querySelector("#giocatori-lista");
const listaStorico = document.querySelector("#lista-storico");


/* ---------- 2. AVATAR ---------- */

// Crea una piccola immagine SVG con dentro un'emoji.
// servono come segnaposto: al posto della  emoji posso creare immagini mie e metterle nella folder
function emoji(simbolo) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
        '<text x="50" y="54" font-size="70" text-anchor="middle" dominant-baseline="middle">' +
        simbolo + '</text></svg>';
    return "data:image/svg+xml," + encodeURIComponent(svg);
}

// un oggetto: ogni chiave è una categoria, ogni valore è un array di immagini (in un secondo momento posso sostituire con imm vere)
const avatar = {
    Fantasy: [emoji("🧙"), emoji("🧝"), emoji("🐉"), emoji("🧚")],
    Animali: [emoji("🐶"), emoji("🐱"), emoji("🦊"), emoji("🐼")],
    Personaggi: [emoji("🥷"), emoji("🤖"), emoji("👽"), emoji("🦸")]
};


/* ---------- 3. STATO DELLA PARTITA ---------- */

let facceDado = 6;
let giocatori = [];          // { id, nome, avatar, punti }
let storico = [];            // { nome, facce, risultato }
let chiTiraId = null;        // null significa "Tiro libero"
let ultimoTiro = null;       // serve per "Aggiungi punti"
let staTirando = false;

let categoriaScelta = "Fantasy";
let avatarScelto = avatar.Fantasy[0];


/* ---------- 4. SALVATAGGIO ---------- */ 

// localStorage salva solo testo: JSON.stringify trasforma i dati in testo
function salva() {
    const dati = { giocatori: giocatori, storico: storico };
    try {
        localStorage.setItem("dadiEGloria", JSON.stringify(dati));
    } catch (errore) {
        console.log("Salvataggio non disponibile", errore);
    }
}

// JSON.parse fa il contrario ovvero da testo a dati
function carica() {
    try {
        const dati = JSON.parse(localStorage.getItem("dadiEGloria"));
        if (dati) {
            giocatori = dati.giocatori;
            storico = dati.storico;
        }
    } catch (errore) {
        console.log("Nessun salvataggio leggibile", errore);
    }
}


/* ---------- 5. CREA HTML ---------- */

// crea un elemento HTML con una classe e un testo
function creaElemento(tag, classe, testo) {
    const elemento = document.createElement(tag);
    if (classe) {
        elemento.className = classe;
    }
    if (testo !== undefined) {
        elemento.textContent = testo;
    }
    return elemento;
}

function creaPulsante(classe, testo, alClick) {
    const pulsante = creaElemento("button", classe, testo);
    pulsante.type = "button";   // così dentro un form non lo invia
    pulsante.addEventListener("click", alClick);
    return pulsante;
}


/* ---------- 6. DISEGNARE LA PAGINA ---------- */

function mostraAvatar() {
    // svuoto e ricreo i pulsanti delle categorie
    boxCategorie.innerHTML = "";

    Object.keys(avatar).forEach(function(categoria) {
        const pulsante = creaPulsante("", categoria, function() {
            categoriaScelta = categoria;
            avatarScelto = avatar[categoria][0];
            mostraAvatar();
        });
        if (categoria === categoriaScelta) {
            pulsante.classList.add("selezionato");
        }
        boxCategorie.appendChild(pulsante);
    });

    // poi le immagini della categoria scelta
    boxAvatar.innerHTML = "";

    avatar[categoriaScelta].forEach(function(immagine, indice) {
        const pulsante = creaPulsante("", "", function() {
            avatarScelto = immagine;
            mostraAvatar();
        });
        pulsante.setAttribute("aria-label", categoriaScelta + " " + (indice + 1));
        if (immagine === avatarScelto) {
            pulsante.classList.add("selezionato");
        }

        const img = creaElemento("img", "avatar");
        img.src = immagine;
        img.alt = "";
        pulsante.appendChild(img);
        boxAvatar.appendChild(pulsante);
    });
}

function mostraChiTira() {
    listaChiTira.innerHTML = "";

    // "Tiro libero" + una voce per ogni giocatore che è stato creato
    const voci = [{ id: null, nome: "Tiro libero" }].concat(giocatori);

    voci.forEach(function(voce) {
        const li = creaElemento("li");
        const pulsante = creaPulsante("", voce.nome, function() {
            if (staTirando) {
                return;
            }
            chiTiraId = voce.id;
            nascondiAggiungiPunti();
            mostraChiTira();
        });
        if (voce.id === chiTiraId) {
            pulsante.classList.add("selezionato");
        }
        li.appendChild(pulsante);
        listaChiTira.appendChild(li);
    });
}

function mostraGiocatori() {
    listaGiocatori.innerHTML = "";

    // classifica: copio l'array con [...] e ordino la copia dal più alto
    const classifica = [...giocatori].sort(function(a, b) {
        return b.punti - a.punti;
    });

    classifica.forEach(function(giocatore) {
        const li = creaElemento("li", "giocatore");

        const img = creaElemento("img", "avatar");
        img.src = giocatore.avatar;
        img.alt = "";

        const info = creaElemento("div", "info");
        const nome = creaElemento("span", "nome", giocatore.nome);
        const controlli = creaElemento("div", "controlli");

        const meno = creaPulsante("meno", "−", function() {
            cambiaPunti(giocatore.id, -1);
        });
        const punti = creaElemento("span", "punti", giocatore.punti);
        const piu = creaPulsante("piu", "+", function() {
            cambiaPunti(giocatore.id, 1);
        });
        const rimuovi = creaPulsante("rimuovi", "✕", function() {
            rimuoviGiocatore(giocatore.id);
        });
        rimuovi.setAttribute("aria-label", "Rimuovi " + giocatore.nome);

        controlli.append(meno, punti, piu, rimuovi);
        info.append(nome, controlli);
        li.append(img, info);
        listaGiocatori.appendChild(li);
    });
}

function mostraStorico() {
    listaStorico.innerHTML = "";

    if (storico.length === 0) {
        listaStorico.appendChild(creaElemento("li", "vuoto", "Nessun tiro, per ora."));
        return;
    }

    storico.forEach(function(tiro) {
        const testo = tiro.nome + " ha fatto " + tiro.risultato + " con un D" + tiro.facce;
        listaStorico.appendChild(creaElemento("li", "", testo));
    });
}

function mostraTutto() {
    mostraChiTira();
    mostraGiocatori();
    mostraStorico();
}


/* ---------- 7. AZIONI ---------- */

// find restituisce il primo giocatore con quell'id (o undefined)
function trovaGiocatore(id) {
    return giocatori.find(function(giocatore) {
        return giocatore.id === id;
    });
}

function cambiaPunti(id, quanto) {
    const giocatore = trovaGiocatore(id);
    if (!giocatore) {
        return;
    }
    giocatore.punti = giocatore.punti + quanto;
    salva();
    mostraGiocatori();
}

function rimuoviGiocatore(id) {
    if (staTirando || !confirm("Vuoi rimuovere questo giocatore?")) {
        return;
    }
    // filter tiene tutti tranne quello da togliere
    giocatori = giocatori.filter(function(giocatore) {
        return giocatore.id !== id;
    });
    if (chiTiraId === id) {
        chiTiraId = null;
    }
    if (ultimoTiro && ultimoTiro.id === id) {
        nascondiAggiungiPunti();
    }
    salva();
    mostraTutto();
}

function nascondiAggiungiPunti() {
    ultimoTiro = null;
    pulsanteAggiungiPunti.hidden = true;
}


/* ---------- 8. IL TIRO ---------- */

// numero intero casuale da 1 a max facce dado
function numeroCasuale(facce) {
    return Math.floor(Math.random() * facce) + 1;
}

function tiraDado() {
    staTirando = true;
    pulsanteTira.disabled = true;
    pulsanteNuovaPartita.disabled = true;
    nascondiAggiungiPunti();

    // "fotografo" dado e giocatore nel momento del click
    const facce = facceDado;
    const giocatore = trovaGiocatore(chiTiraId);

    // animazione un po' becera ma secondaria
    let giri = 0;
    const animazione = setInterval(function() {
        numeroDado.textContent = numeroCasuale(facce);
        giri++;

        if (giri === 10) {
            clearInterval(animazione);
            concludiTiro(facce, giocatore);
        }
    }, 80);
}

function concludiTiro(facce, giocatore) {
    const risultato = numeroCasuale(facce);
    numeroDado.textContent = risultato;

    // unshift aggiunge in cima: il tiro più recente è il primo
    storico.unshift({
        nome: giocatore ? giocatore.nome : "Tiro libero",
        facce: facce,
        risultato: risultato
    });
    if (storico.length > 30) {
        storico.pop();      // tengo solo gli ultimi 30
    }

    if (giocatore) {
        ultimoTiro = { id: giocatore.id, punti: risultato };
        pulsanteAggiungiPunti.textContent = "Aggiungi " + risultato + " punti a " + giocatore.nome;
        pulsanteAggiungiPunti.hidden = false;
    }

    staTirando = false;
    pulsanteTira.disabled = false;
    pulsanteNuovaPartita.disabled = false;
    salva();
    mostraStorico();
}


/* ---------- 9. EVENTI ---------- */

// la scelta del dado
pulsantiDadi.forEach(function(pulsante) {
    pulsante.addEventListener("click", function() {
        facceDado = Number(pulsante.dataset.facce);

        pulsantiDadi.forEach(function(p) {
            p.classList.remove("selezionato");
        });
        pulsante.classList.add("selezionato");
    });
});

pulsanteTira.addEventListener("click", tiraDado);

pulsanteAggiungiPunti.addEventListener("click", function() {
    if (ultimoTiro) {
        cambiaPunti(ultimoTiro.id, ultimoTiro.punti);
        nascondiAggiungiPunti();    // così non si aggiungono due volte
    }
});

formGiocatore.addEventListener("submit", function(evento) {
    evento.preventDefault();        // il form non deve ricaricare la pagina

    const nome = inputNome.value.trim();   // trim toglie gli spazi ai lati
    if (nome === "") {
        return;
    }

    giocatori.push({
        id: Date.now(),             // numero diverso per ogni giocatore
        nome: nome,
        avatar: avatarScelto,
        punti: 0
    });

    inputNome.value = "";
    salva();
    mostraTutto();
});

// nuova partita: restano i giocatori, si azzerano punti e storico
pulsanteNuovaPartita.addEventListener("click", function() {
    if (!confirm("Azzerare punti e storico?")) {
        return;
    }
    giocatori.forEach(function(giocatore) {
        giocatore.punti = 0;
    });
    storico = [];
    numeroDado.textContent = "?";
    nascondiAggiungiPunti();
    salva();
    mostraTutto();
});


/* ---------- 10. AVVIO ---------- */

carica();
mostraAvatar();
mostraTutto();   // questo per cancellare il giocatore di esempio messo in html
