import { initializeApp } from "https://gstatic.com";
import { getDatabase, ref, push, onValue, remove } from "https://gstatic.com";

// Tu wkleimy Twoją konfigurację z Google Firebase w następnym kroku
const firebaseConfig = {
  apiKey: "AIzaSyBF-KhYdeSYR7sWHlECq4hGc9-fZvk11so",
  authDomain: "lista-zakupow-pwa.firebaseapp.com",
  projectId: "lista-zakupow-pwa",
  storageBucket: "lista-zakupow-pwa.firebasestorage.app",
  messagingSenderId: "979509470005",
  appId: "1:979509470005:web:36567e191a2c8450e1627c"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const listInDB = ref(database, "shoppingList");

const itemInput = document.getElementById("item-input");
const addBtn = document.getElementById("add-btn");
const shoppingListEl = document.getElementById("shopping-list");

addBtn.addEventListener("click", () => {
    const inputValue = itemInput.value.trim();
    if (inputValue) {
        push(listInDB, inputValue);
        itemInput.value = "";
    }
});

onValue(listInDB, function(snapshot) {
    shoppingListEl.innerHTML = ""; // Czyszczenie listy przed odświeżeniem
    
    if (snapshot.exists()) {
        const itemsArray = Object.entries(snapshot.val());
        
        for (let i = 0; i < itemsArray.length; i++) {
            let currentItem = itemsArray[i];
            let itemID = currentItem[0];    // Unikalny klucz z bazy danych
            let itemValue = currentItem[1]; // Tekst produktu (np. "Chleb")
            
            let newEl = document.createElement("li");
            newEl.textContent = itemValue;
            
            let deleteBtn = document.createElement("button");
            deleteBtn.textContent = "X";
            deleteBtn.className = "delete-btn";
            
            // Bezpieczne usuwanie przedmiotu z chmury
            deleteBtn.addEventListener("click", function() {
                const exactLocationOfItemInDB = ref(database, `shoppingList/${itemID}`);
                remove(exactLocationOfItemInDB);
            });
            
            newEl.append(deleteBtn);
            shoppingListEl.append(newEl);
        }
    } else {
        shoppingListEl.innerHTML = "<li>Lista jest pusta 👍</li>";
    }
});


if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('SW załadowany!'))
      .catch(err => console.log('Błąd SW:', err));
  });
}
