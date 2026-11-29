const firebaseConfig = {
    apiKey: "AIzaSyBF-KhYdeSYR7sWHlECq4hGc9-fZvk11so",
    authDomain: "lista-zakupow-pwa.firebaseapp.com",
    databaseURL: "https://lista-zakupow-pwa-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "lista-zakupow-pwa",
    storageBucket: "lista-zakupow-pwa.firebasestorage.app",
    messagingSenderId: "979509470005",
    appId: "1:979509470005:web:36567e191a2c8450e1627c"
};

// Inicjalizacja przy użyciu klasycznej metody globalnej
firebase.initializeApp(firebaseConfig);
const database = firebase.database("https://lista-zakupow-pwa-default-rtdb.europe-west1.firebasedatabase.app");
const listInDB = database.ref("shoppingList");

const itemInput = document.getElementById("item-input");
const addBtn = document.getElementById("add-btn");
const shoppingListEl = document.getElementById("shopping-list");

// Obsługa przycisku Dodaj
addBtn.addEventListener("click", () => {
    const inputValue = itemInput.value.trim();
    if (inputValue) {
        listInDB.push(inputValue); // Zapis do chmury Google
        itemInput.value = "";
    }
});

// Nasłuchiwanie zmian w bazie i wyświetlanie na ekranie
listInDB.on("value", function(snapshot) {
    shoppingListEl.innerHTML = "";
    
    if (snapshot.exists()) {
        const snapshotValue = snapshot.val();
        
        Object.keys(snapshotValue).forEach((itemID) => {
            let itemValue = snapshotValue[itemID];
            
            let newEl = document.createElement("li");
            newEl.textContent = itemValue;
            
            let deleteBtn = document.createElement("button");
            deleteBtn.textContent = "X";
            deleteBtn.className = "delete-btn";
            
            deleteBtn.addEventListener("click", function() {
                database.ref("shoppingList/" + itemID).remove(); // Usuwanie z chmury
            });
            
            newEl.append(deleteBtn);
            shoppingListEl.append(newEl);
        });
    } else {
        shoppingListEl.innerHTML = "<li>Lista jest pusta 👍</li>";
    }
});

// Rejestracja Service Workera dla PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('SW załadowany!'))
      .catch(err => console.log('Błąd SW:', err));
  });
}