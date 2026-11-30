import { initializeApp } from "https://gstatic.com";
import { getDatabase, ref, push, onValue, remove, update } from "https://gstatic.com";

const firebaseConfig = {
    apiKey: "AIzaSyBF-KhYdeSYR7sWHlECq4hGc9-fZvk11so",
    authDomain: "://firebaseapp.com",
    databaseURL: "https://firebasedatabase.app",
    projectId: "lista-zakupow-pwa",
    storageBucket: "lista-zakupow-pwa.firebasestorage.app",
    messagingSenderId: "979509470005",
    appId: "1:979509470005:web:36567e191a2c8450e1627c"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const listsRef = ref(database, "allLists");

// Pobieranie elementów DOM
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

// Funkcja pomocnicza do generowania sformatowanej daty i godziny
function getFormattedDate() {
    const now = new Date();
    return now.toLocaleDateString("pl-PL") + " " + now.toLocaleTimeString("pl-PL", { hour: '2-digit', minute: '2-digit' });
}

// Przełączanie ekranów
function switchScreen(toDashboard) {
    if (toDashboard) {
        // Czyszczenie parametru URL przy powrocie do dashboardu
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

// Tworzenie nowej listy
createListBtn.addEventListener("click", () => {
    const name = newListNameInput.value.trim();
    if (name) {
        const dateString = getFormattedDate();
        push(listsRef, { title: name, createdAt: dateString });
        newListNameInput.value = "";
    }
});

// Nasłuchiwanie zmian w spisie list (Dashboard)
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

        // OBSŁUGA WSPÓŁDZIELENIA: Jeśli w URL znajduje się parametr ?list=ID_LISTY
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

// Otwieranie konkretnej listy zakupów
function openList(listID, title, date) {
    currentListID = listID;
    currentListTitle.textContent = "📋 " + title;
    currentListDate.textContent = "Utworzono: " + date;
    
    // Aktualizacja URL bez przeładowania strony, żeby link można było łatwo skopiować
    const newUrl = window.location.pathname + "?list=" + listID;
    window.history.pushState({ listID }, "", newUrl);
    
    switchScreen(false);

    const currentItemsRef = ref(database, "allLists/" + listID + "/items");
    
    if (unsubscribeItems) unsubscribeItems();

    unsubscribeItems = onValue(currentItemsRef, (snapshot) => {
        shoppingListEl.innerHTML = "";
        if (snapshot.exists()) {
            const itemsData = snapshot.val();
            
            // Podział produktów na aktywne (niekupione) oraz odhaczone (kupione)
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

            // GRUPOWANIE AKTYWNYCH według kategorii
            const categories = {};
            activeItems.forEach(item => {
                const cat = item.category || "Inne";
                if (!categories[cat]) categories[cat] = [];
                categories[cat].push(item);
            });

            // RENDEROWANIE: Najpierw aktywne pogrupowane w kategorie
            Object.keys(categories).forEach(catName => {
                let catHeader = document.createElement("div");
                catHeader.className = "category-header";
                catHeader.textContent = catName;
                shoppingListEl.appendChild(catHeader);

                categories[catName].forEach(item => {
                    shoppingListEl.appendChild(createItemElement(item));
                });
            });

            // RENDEROWANIE: Na samym dole wszystkie kupione produkty w jednej sekcji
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

// Funkcja tworząca pojedynczy wiersz produktu (li)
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

// Dodawanie nowego produktu z kategorią i datą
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
        itemCategorySelect.value = "Inne"; // Reset kategorii do domyślnej
    }
});

// Obsługa przycisku udostępniania linku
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

// Rejestracja Service Workera dla trybu PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js');
    });
}
