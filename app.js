// === THEME SELECTION ===
function applyTheme(themeName) {
  document.documentElement.setAttribute("data-theme", themeName);
  localStorage.setItem("recipe-theme", themeName);

  document.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-set-theme") === themeName);
  });
}

// Load saved theme immediately
applyTheme(localStorage.getItem("recipe-theme") || "navy");

// Wire up swatch buttons on index.html
document.querySelectorAll("[data-set-theme]").forEach((btn) => {
  btn.addEventListener("click", () => {
    applyTheme(btn.getAttribute("data-set-theme"));
  });
});





// Starter sample recipes saved in localStorage so the app works offline
const DEFAULT_RECIPES = [
  {
    id: "1",
    title: "Classic Pancakes",
    prepTime: "15 mins",
    ingredients: ["1 cup flour", "1 tbsp sugar", "1 cup milk", "1 egg", "1 tbsp melted butter"],
    instructions: "Whisk dry ingredients. Stir in milk, egg, and butter. Cook on a greased skillet until bubbles form, then flip."
  },
  {
    id: "2",
    title: "Avocado Toast",
    prepTime: "5 mins",
    ingredients: ["2 slices sourdough bread", "1 ripe avocado", "Pinch of salt", "Red pepper flakes"],
    instructions: "Toast bread. Mash avocado with salt, spread on toast, and top with red pepper flakes."
  }
];

// Gets recipes that are stored locally with json
function getRecipes() {
  const stored = localStorage.getItem("recipes");
  if (!stored) {
    localStorage.setItem("recipes", JSON.stringify(DEFAULT_RECIPES));
    return DEFAULT_RECIPES;
  }
  return JSON.parse(stored);
}

// HOME PAGE: Render recipe cards with "View Recipe" button links
const recipeListEl = document.getElementById("recipe-list");
if (recipeListEl) {
  const recipes = getRecipes();
  recipeListEl.innerHTML = recipes
    .map(
      (r) => `
      <div class="card recipe-card">
        <div>
          <h2 class="recipe-title">${r.title}</h2>
          <p class="recipe-meta">Prep time: ${r.prepTime}</p>
        </div>
        <a href="recipe.html?id=${r.id}" class="btn btn-secondary">View Recipe</a>
      </div>
    `
    )
    .join("");
}

// ADD / EDIT RECIPE PAGE: Pre-fill if ?id= is in the URL, then save or update
const addForm = document.getElementById("add-recipe-form");
if (addForm) {
  const params = new URLSearchParams(window.location.search);
  const editId = params.get("id");
  const recipes = getRecipes();
  const existingRecipe = editId ? recipes.find((r) => r.id === editId) : null;

  if (existingRecipe) {
    const heading = document.querySelector(".app-header h1");
    if (heading) heading.textContent = "Edit Recipe:";
    document.getElementById("title").value = existingRecipe.title;
    document.getElementById("prepTime").value = existingRecipe.prepTime;
    document.getElementById("ingredients").value = existingRecipe.ingredients.join("\n");
    document.getElementById("instructions").value = existingRecipe.instructions;
  }

  addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const updatedRecipes = getRecipes();
    const recipeData = {
      id: existingRecipe ? existingRecipe.id : Date.now().toString(),
      title: document.getElementById("title").value.trim(),
      prepTime: document.getElementById("prepTime").value.trim(),
      ingredients: document
        .getElementById("ingredients")
        .value.split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      instructions: document.getElementById("instructions").value.trim()
    };

    if (existingRecipe) {
      const index = updatedRecipes.findIndex((r) => r.id === existingRecipe.id);
      updatedRecipes[index] = recipeData;
      localStorage.setItem("recipes", JSON.stringify(updatedRecipes));
      window.location.href = `recipe.html?id=${existingRecipe.id}`;
    } else {
      updatedRecipes.push(recipeData);
      localStorage.setItem("recipes", JSON.stringify(updatedRecipes));
      window.location.href = "index.html";
    }
  });
}

// VIEW RECIPE PAGE: Display details + wire up Edit and Remove buttons
const detailEl = document.getElementById("recipe-detail");
if (detailEl) {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const recipes = getRecipes();
  const recipe = recipes.find((r) => r.id === id);

  const editLink = document.getElementById("edit-recipe-link");
  const deleteBtn = document.getElementById("delete-recipe-btn");
  const actionsRow = document.getElementById("recipe-actions");

  if (recipe) {
    detailEl.innerHTML = `
      <h2 class="recipe-title">${recipe.title}</h2>
      <p class="recipe-meta">Prep time: ${recipe.prepTime}</p>
      <div class="detail-section">
        <h3>Ingredients:</h3>
        <ul>${recipe.ingredients.map((item) => `<li>${item}</li>`).join("")}</ul>
      </div>
      <div class="detail-section">
        <h3>Instructions:</h3>
        <p>${recipe.instructions}</p>
      </div>
    `;

    if (editLink) {
      editLink.href = `add-recipe.html?id=${recipe.id}`;
    }

    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => {
        const shouldDelete = window.confirm(`Remove "${recipe.title}"?`);
        if (!shouldDelete) return;

        const remaining = getRecipes().filter((r) => r.id !== recipe.id);
        localStorage.setItem("recipes", JSON.stringify(remaining));
        window.location.href = "index.html";
      });
    }
  } else {
    detailEl.innerHTML = `<p>Recipe not found.</p>`;
    if (actionsRow) actionsRow.style.display = "none";
  }
}


// ----- Adds toggle to keep screen awake -----
const wakeLockCheckbox = document.getElementById('keep-screen-on');
let wakeLock = null;

async function enableWakeLock() {
  if (!('wakeLock' in navigator)) {
    alert('Your browser does not support keeping the screen on.');
    wakeLockCheckbox.checked = false;
    return;
  }

  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => {
      // Keeps UI accurate if the OS releases the lock automatically
      if (document.visibilityState === 'visible') {
        wakeLockCheckbox.checked = false;
      }
    });
  } catch (err) {
    wakeLockCheckbox.checked = false;
  }
}

if (wakeLockCheckbox) {
  wakeLockCheckbox.addEventListener('change', async () => {
    if (wakeLockCheckbox.checked) {
      await enableWakeLock();
    } else if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  });

  // Re-acquire lock if user switches tabs/apps and returns
  document.addEventListener('visibilitychange', async () => {
    if (wakeLockCheckbox.checked && document.visibilityState === 'visible') {
      await enableWakeLock();
    }
  });
}
// ---- end toggle ------



//Register the PWA Service Worker
// if ("serviceWorker" in navigator) {
//   navigator.serviceWorker.register("sw.js");
// }
