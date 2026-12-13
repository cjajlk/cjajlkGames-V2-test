/* =========================================================
   🌙 NOCTURNE ENGINE — DATA LOADER
   ========================================================= */

async function loadJSON(path) {
    try {
        const res = await fetch(path);
        if (!res.ok) throw new Error("Erreur chargement : " + path);
        return await res.json();
    } catch (err) {
        console.error("❌ Impossible de charger", path, err);
        return null;
    }
}

window.GameData = {
    mascotteSkins: [],
    orbeSkins: [],
    backgrounds: [],
    packs: []
};

async function loadAllGameData() {

    const [masc, orbs, bgs, pks, menuChar] = await Promise.all([
        loadJSON("data/mascotte_skins.json"),
        loadJSON("data/orb_skins.json"),
        loadJSON("data/backgrounds.json?v=atl-p1"),
        loadJSON("data/packs.json?v=atl-p1"),
        loadJSON("data/menu_characters.json")
    ]);
    if (![masc?.skins, orbs?.orbeSkins, bgs?.backgrounds].every(list => Array.isArray(list) && list.length)) {
        throw new Error("Illustrations du jeu indisponibles");
    }

    GameData.mascotteSkins = masc?.skins || [];
    GameData.orbeSkins = orbs?.orbeSkins || [];
    GameData.backgrounds = bgs?.backgrounds || [];
    GameData.packs = pks?.packs || [];
    GameData.menuCharacters = menuChar || {}; // ✅ AJOUT

    console.log("📁 Données chargées : ", GameData);
}

