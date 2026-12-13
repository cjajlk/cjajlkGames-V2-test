window.GameAssets = {
    images: Object.create(null),
    async load(assets) {
        await Promise.all(assets.filter(asset => asset?.id && asset.src).map(asset => new Promise(resolve => {
            const img = new Image();
            img.onload = () => { this.images[asset.id] = img; resolve(); };
            img.onerror = () => { console.warn("Image indisponible :", asset.src); resolve(); };
            img.src = asset.src;
        })));
    }
};

function buildAssetsMap(data) {
    const mascotte = data.mascotteSkins.find(item => item.id === equippedMascotte) || data.mascotteSkins[0];
    const background = getPlayableBackgrounds()[currentBackgroundIndex] || data.backgrounds[0];
    return [
        { id: "background", src: background?.img },
        { id: "mascotte", src: mascotte?.img }
    ];
}
