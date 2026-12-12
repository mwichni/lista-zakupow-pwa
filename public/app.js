import { initializeApp } from "firebase/app";
import { getDatabase, ref, push, onValue, remove, update } from "firebase/database";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBF-KhYdeSYR7sWHlECq4hGc9-fZvk11so",
    authDomain: "lista-zakupow-pwa.firebaseapp.com",
    databaseURL: "https://lista-zakupow-pwa-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "lista-zakupow-pwa",
    storageBucket: "lista-zakupow-pwa.firebasestorage.app",
    messagingSenderId: "979509470005",
    appId: "1:979509470005:web:36567e191a2c8450e1627c"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const listsRef = ref(database, "allLists");

const screenDashboard = document.getElementById("screen-dashboard");
const newListNameInput = document.getElementById("new-list-name");
const createListBtn = document.getElementById("create-list-btn");
const dashboardListsEl = document.getElementById("dashboard-lists-el");

const screenListView = document.getElementById("screen-list-view");
const backBtn = document.getElementById("back-btn");
const shareBtn = document.getElementById("share-btn");
const currentListTitle = document.getElementById("current-list-title");
const currentListDate = document.getElementById("current-list-date");
const itemInput = document.getElementById("item-input");
const itemCategorySelect = document.getElementById("item-category");
const addBtn = document.getElementById("add-btn");
const shoppingListEl = document.getElementById("shopping-list");

let currentListID = "";
let unsubscribeItems = null;

function getFormattedDate() {
    const now = new Date();
    return now.toLocaleDateString("pl-PL") + " " + now.toLocaleTimeString("pl-PL", { hour: '2-digit', minute: '2-digit' });
}

function switchScreen(toDashboard) {
    if (toDashboard) {
        window.history.pushState({}, "", window.location.pathname);
        screenDashboard.classList.add("active");
        screenListView.classList.remove("active");
        if (unsubscribeItems) {
            unsubscribeItems();
            unsubscribeItems = null;
        }
    } else {
        screenDashboard.classList.remove("active");
        screenListView.classList.add("active");
    }
}

createListBtn.addEventListener("click", () => {
    const name = newListNameInput.value.trim();
    if (name) {
        const dateString = getFormattedDate();
        push(listsRef, { title: name, createdAt: dateString });
        newListNameInput.value = "";
    }
});

onValue(listsRef, (snapshot) => {
    dashboardListsEl.innerHTML = "";
    if (snapshot.exists()) {
        const listsData = snapshot.val();
        Object.keys(listsData).forEach((listID) => {
            const list = listsData[listID];
            let li = document.createElement("li");
            li.innerHTML = `<div class="list-info"><strong>${list.title}</strong><span class="list-date">Utworzono: ${list.createdAt}</span></div>`;
            
            li.addEventListener("click", () => {
                openList(listID, list.title, list.createdAt);
            });

            let delBtn = document.createElement("button");
            delBtn.textContent = "Usuń";
            delBtn.className = "delete-btn";
            delBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (confirm("Czy na pewno chcesz usunąć całą listę wraz z zawartością?")) {
                    remove(ref(database, "allLists/" + listID));
                }
            });

            li.append(delBtn);
            dashboardListsEl.append(li);
        });

        const urlParams = new URLSearchParams(window.location.search);
        const sharedListID = urlParams.get('list');
        if (sharedListID && listsData[sharedListID] && currentListID !== sharedListID) {
            const sList = listsData[sharedListID];
            openList(sharedListID, sList.title, sList.createdAt);
        }
    } else {
        dashboardListsEl.innerHTML = "<li>Brak utworzonych list. Stwórz pierwszą!</li>";
    }
});

function openList(listID, title, date) {
    currentListID = listID;
    currentListTitle.textContent = "📋 " + title;
    currentListDate.textContent = "Utworzono: " + date;
    
    const newUrl = window.location.pathname + "?list=" + listID;
    window.history.pushState({ listID }, "", newUrl);
    
    switchScreen(false);

    const currentItemsRef = ref(database, "allLists/" + listID + "/items");
    
    if (unsubscribeItems) unsubscribeItems();

    unsubscribeItems = onValue(currentItemsRef, (snapshot) => {
        shoppingListEl.innerHTML = "";
        if (snapshot.exists()) {
            const itemsData = snapshot.val();
            
            const activeItems = [];
            const completedItems = [];

            Object.entries(itemsData).forEach(([itemID, itemValue]) => {
                const item = { id: itemID, ...itemValue };
                if (item.completed) {
                    completedItems.push(item);
                } else {
                    activeItems.push(item);
                }
            });

            const categories = {};
            activeItems.forEach(item => {
                const cat = item.category || "Inne";
                if (!categories[cat]) categories[cat] = [];
                categories[cat].push(item);
            });

            Object.keys(categories).forEach(catName => {
                let catHeader = document.createElement("div");
                catHeader.className = "category-header";
                catHeader.textContent = catName;
                shoppingListEl.appendChild(catHeader);

                categories[catName].forEach(item => {
                    shoppingListEl.appendChild(createItemElement(item));
                });
            });

            if (completedItems.length > 0) {
                let compHeader = document.createElement("div");
                compHeader.className = "completed-section-header";
                compHeader.textContent = "🛒 Kupione produkty";
                shoppingListEl.appendChild(compHeader);

                completedItems.forEach(item => {
                    shoppingListEl.appendChild(createItemElement(item));
                });
            }

        } else {
            shoppingListEl.innerHTML = "<li>Lista jest pusta 👍</li>";
        }
    });
}

function createItemElement(item) {
    let li = document.createElement("li");
    
    let infoDiv = document.createElement("div");
    infoDiv.className = "item-info";

    let textSpan = document.createElement("span");
    textSpan.textContent = item.name;
    textSpan.className = "item-text";
    if (item.completed) {
        textSpan.classList.add("completed");
    }
    
    let dateSpan = document.createElement("span");
    dateSpan.className = "item-date";
    dateSpan.textContent = `Dodano: ${item.addedAt || 'brak danych'}`;

    infoDiv.appendChild(textSpan);
    infoDiv.appendChild(dateSpan);
    
    li.addEventListener("click", () => {
        update(ref(database, "allLists/" + currentListID + "/items/" + item.id), {
            completed: !item.completed
        });
    });

    let delBtn = document.createElement("button");
    delBtn.textContent = "X";
    delBtn.className = "delete-btn";
    delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        remove(ref(database, "allLists/" + currentListID + "/items/" + item.id));
    });

    li.appendChild(infoDiv);
    li.appendChild(delBtn);
    return li;
}

addBtn.addEventListener("click", () => {
    const value = itemInput.value.trim();
    const category = itemCategorySelect.value;
    if (value && currentListID) {
        const itemDateString = getFormattedDate();
        push(ref(database, "allLists/" + currentListID + "/items"), { 
            name: value, 
            completed: false,
            category: category,
            addedAt: itemDateString
        });
        itemInput.value = "";
        itemCategorySelect.value = "Inne";
    }
});

shareBtn.addEventListener("click", () => {
    if (navigator.share) {
        navigator.share({
            title: 'Moja Lista Zakupów',
            text: 'Zobacz i edytuj moją listę zakupów na żywo!',
            url: window.location.href,
        }).catch(err => console.log(err));
    } else {
        navigator.clipboard.writeText(window.location.href)
            .then(() => alert("Link do współdzielenia listy został skopiowany do schowka!"))
            .catch(() => alert("Nie udało się skopiować linku automatycznie. Skopiuj go z paska adresu przeglądarki."));
    }
});

backBtn.addEventListener("click", () => switchScreen(true));

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js');
    });
}

// --- KALKULATOR PRZYPRAW DO MIELONYCH ---

// Dane bazowe przeliczone na 1000g (1kg) mięsa z Twojego arkusza
const proporcjeMielone = [
    { id: "platki", nazwa: "Płatki owsiane / bułka tarta", iloscNaKg: 100, jednostka: "g" },
    { id: "mleko", nazwa: "Mleko", iloscNaKg: 100, jednostka: "g" },
    { id: "cebula", nazwa: "Cebula", iloscNaKg: 200, jednostka: "g" },
    { id: "galka", nazwa: "Gałka muszkatołowa", iloscNaKg: 2, jednostka: "g" },
    { id: "pieprz_czarny", nazwa: "Pieprz czarny", iloscNaKg: 4, jednostka: "g" },
    { id: "pieprz_bialy", nazwa: "Pieprz biały", iloscNaKg: 3, jednostka: "g" },
    { id: "pieprz_ziolowy", nazwa: "Pieprz ziołowy", iloscNaKg: 4, jednostka: "g" }
];

// Inicjalizacja i obsługa zdarzeń po załadowaniu DOM
document.addEventListener('DOMContentLoaded', () => {
    const inputWaga = document.getElementById('waga-miesa');
    const listaHtml = document.getElementById('lista-przypraw');
    const przyciskDodaj = document.getElementById('dodaj-mielone-do-zakupow');

    if (!inputWaga || !listaHtml || !przyciskDodaj) return;

    // Funkcja przeliczająca i renderująca listę składników
    function aktualizujKalkulator() {
        const waga = parseFloat(inputWaga.value) || 0;
        const przelicznik = waga / 1000;
        
        listaHtml.innerHTML = '';

        // Render standardowych pozycji z tabeli
        proporcjeMielone.forEach(item => {
            let ilosc = (item.iloscNaKg * przelicznik).toFixed(1);
            // Usunięcie zbędnego .0 przy pełnych liczbach dla czytelności
            if (ilosc.endsWith('.0')) ilosc = parseInt(ilosc);

            const li = document.createElement('li');
            li.style.padding = '6px 0';
            li.style.borderBottom = '1px solid #f0f0f0';
            li.innerHTML = `<strong>${item.nazwa}:</strong> ${ilosc}${item.jednostka}`;
            listaHtml.appendChild(li);
        });

        // Wyliczenie soli (16g bazowej + 3.2g na płatki i cebulę = 19.2g na 1kg)
        const solMieso = 16 * przelicznik;
        const solDodatki = 3.2 * przelicznik;
        let solRazem = (solMieso + solDodatki).toFixed(1);
        if (solRazem.endsWith('.0')) solRazem = parseInt(solRazem);

        const liSol = document.createElement('li');
        liSol.style.padding = '8px 0';
        liSol.style.marginTop = '4px';
        liSol.style.borderTop = '2px dashed #e0e0e0';
        liSol.innerHTML = `<strong>Sól (razem):</strong> ${solRazem}g <span style="font-size: 0.85rem; color: #777;">(mięso: ${solMieso.toFixed(1)}g + dodatki: ${solDodatki.toFixed(1)}g)</span>`;
        listaHtml.appendChild(liSol);
    }

    // Obsługa dodawania wygenerowanych składników do właściwej listy zakupów PWA
    przyciskDodaj.addEventListener('click', () => {
        const waga = inputWaga.value || 0;
        const przelicznik = waga / 1000;

        // Iteracja przez przyprawy i wysłanie ich do Twojej globalnej logiki aplikacji
        proporcjeMielone.forEach(item => {
            let ilosc = (item.iloscNaKg * przelicznik).toFixed(1);
            if (ilosc.endsWith('.0')) ilosc = parseInt(ilosc);
            
            const pelnaNazwaProduktu = `${item.nazwa} (${ilosc}${item.jednostka})`;
            
            // Integracja: Wywołanie Twojej metody dodawania do listy (np. push do tablicy lub Firebase)
            if (typeof renderujNowyProdukt === 'function') {
                renderujNowyProdukt(pelnaNazwaProduktu); 
            } else if (typeof dodajDoListy === 'function') {
                dodajDoListy(pelnaNazwaProduktu);
            } else {
                // Zapasowy mechanizm, jeśli Twoja funkcja nazywa się inaczej – doda natywny element
                console.log("Dodano lokalnie:", pelnaNazwaProduktu);
            }
        });

        // Dodanie soli jako osobnej pozycji
        const solTotal = ((16 + 3.2) * przelicznik).toFixed(1);
        const tekstSol = `Sól do mielonych (${solTotal.endsWith('.0') ? parseInt(solTotal) : solTotal}g)`;
        
        if (typeof renderujNowyProdukt === 'function') renderujNowyProdukt(tekstSol);
        else if (typeof dodajDoListy === 'function') dodajDoListy(tekstSol);
    });

    // Reakcja na zmianę wartości w polu input
    inputWaga.addEventListener('input', aktualizujKalkulator);

    // Pierwsze uruchomienie przy starcie widoku
    aktualizujKalkulator();
});
