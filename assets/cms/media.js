if (location.protocol === "https:" && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./media-worker.js?v=20261219.4", { scope: "./" })
    .catch((error) => {
      console.warn("Media seeking unavailable", error);
    });
}
