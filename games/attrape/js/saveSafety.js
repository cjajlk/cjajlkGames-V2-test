/* Save readers keep the original bytes intact whenever a record is unreadable. */
(() => {
    "use strict";
    const profileKey = "nocturnePlayerProfileV3";
    const lists = ["ownedMascotte", "ownedOrbs", "ownedBackgrounds", "ownedPacks"];
    const defaults = {
        nuit_calme: false, foret_nocturne: false, cite_astrale: true, abysse_nocturne: true
    };
    const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
    const validList = value => Array.isArray(value) && value.every(id => typeof id === "string");
    const validProfile = value => object(value) &&
        ["unlockedTitles", ...lists].every(k => value[k] == null || validList(value[k]));
    const validCampaign = value => object(value) &&
        Object.keys(defaults).every(k => value[k] == null || (object(value[k]) &&
            Array.isArray(value[k].levels) && value[k].levels.length === 5 &&
            value[k].levels.every(done => typeof done === "boolean")));
    const damaged = new Set();
    function read(key, valid) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return null;
            const data = JSON.parse(raw);
            if (valid(data)) return data;
        } catch (_) { /* Keep the original value untouched. */ }
        damaged.add(key);
        return null;
    }
    function check() {
        read(profileKey, validProfile);
        for (const key of lists) read(key, validList);
        read("campaignProgress", validCampaign);
        return damaged.size === 0;
    }
    function notify() {
        const warning = document.getElementById("atl-save-warning");
        if (warning) warning.hidden = false;
    }
    function canWrite() {
        const ok = check();
        if (!ok) notify();
        return ok;
    }
    function list(key, fallback) {
        const parsed = read(key, validList);
        const archived = read(profileKey, validProfile)?.[key];
        return [...new Set([...(parsed || []), ...(validList(archived) ? archived : []), ...fallback])];
    }
    function campaign() {
        const previous = read("campaignProgress", validCampaign) || {};
        const result = { ...previous };
        for (const [id, locked] of Object.entries(defaults)) {
            result[id] = { levels: [false, false, false, false, false], completed: false, locked, ...previous[id] };
        }
        return result;
    }
    check();
    window.ATLSave = Object.freeze({ profile: () => read(profileKey, validProfile), list, campaign, canWrite });
    document.addEventListener("DOMContentLoaded", () => { if (!check()) notify(); });
})();
