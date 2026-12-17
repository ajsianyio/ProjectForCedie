(() => {
  "use strict";

  const config = window.POSTMARKED;
  const stages = [
    { id: "date", name: "The date", title: "The day it began.", intro: "Every letter has a postmark. Ours is the date we celebrate each year." },
    { id: "photo", name: "The picture", title: "Picture this.", intro: "Something came loose in the mail. A little patience will put the picture right." },
    { id: "place", name: "The place", title: "Our first hello.", intro: "One place will always remind me of the first time I met you." },
    { id: "voice", name: "The recording", title: "Music of the day.", intro: "Some things sound sweeter out loud. There's a little recording inside." },
    { id: "letter", name: "The letter", title: "Dear you,", intro: "I wanted you to have these words somewhere you could come back to." },
    { id: "gift", name: "The surprise", title: "One last delivery.", intro: "There's a ticket waiting with your name on it. Give the draw a try." }
  ];
  const main = document.getElementById("main");
  const storeKey = "postmarked:" + config.editionId;
  let opened = readProgress();
  let cleanup;
  let firstRender = true;

  function readProgress() {
    try {
      const value = Number(localStorage.getItem(storeKey));
      return Number.isInteger(value) && value >= 0 && value <= stages.length ? value : 0;
    } catch {
      return 0;
    }
  }

  function setProgress(value) {
    opened = value;
    try { localStorage.setItem(storeKey, String(value)); } catch { /* Still playable in memory. */ }
  }

  function create(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, label, handler) {
    const node = create("button", className, label);
    node.type = "button";
    node.addEventListener("click", handler);
    return node;
  }

  function stamp(stage, className) {
    const node = create("img", className);
    node.src = "assets/stamp-" + stage.id + ".png";
    node.alt = "";
    return node;
  }

  function navigate(id) {
    const hash = "#" + id;
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function cover() {
    main.append(document.getElementById("cover").content.cloneNode(true));
    main.querySelector("[data-address]").textContent = "To " + config.recipient;
    main.querySelector(".cover-intro").textContent = config.introduction;
    main.querySelector(".cover-image").src = config.coverImage;
    main.querySelector(".card-caption").textContent = config.coverCaption;
    main.querySelector(".count-label").textContent = opened + " of " + stages.length + " opened";
    main.querySelector(".cover-action").textContent = opened === stages.length
      ? "Read the final postcard"
      : opened > 0 ? "Continue your letters" : "Open the first envelope";
    main.querySelector(".cover-start").addEventListener("click", () => navigate(stages[opened]?.id || "delivered"));
    const route = main.querySelector(".mail-route");
    stages.forEach((stage, index) => {
      const tile = button("route-tile", "", () => navigate(stage.id));
      tile.disabled = index > opened;
      const state = tile.disabled ? "sealed" : index < opened ? "opened" : "ready to open";
      if (index === opened) tile.classList.add("next-envelope");
      tile.setAttribute("aria-label", "Envelope " + (index + 1) + ", " + stage.name + ", " + state);
      tile.title = tile.disabled ? "Open the previous envelope first" : stage.name;
      tile.append(stamp(stage, ""), create("span", "route-number", String(index + 1).padStart(2, "0")), create("span", "route-name", stage.name));
      const item = document.createElement("li");
      item.append(tile);
      route.append(item);
    });
    document.title = "Postmarked · An anniversary in six envelopes";
  }

  function envelope(index) {
    const stage = stages[index];
    main.append(document.getElementById("stage").content.cloneNode(true));
    const back = main.querySelector(".back-link");
    main.querySelector(".back-label").textContent = index ? "Previous envelope" : "All envelopes";
    back.addEventListener("click", () => navigate(index ? stages[index - 1].id : "home"));
    main.querySelector(".stage-stamp").src = "assets/stamp-" + stage.id + ".png";
    main.querySelector(".stage-index").textContent = "Envelope " + String(index + 1).padStart(2, "0") + " / 06";
    main.querySelector(".stage-title").textContent = stage.title;
    main.querySelector(".stage-intro").textContent = stage.intro;
    const dots = main.querySelector(".step-dots");
    stages.forEach((item, i) => {
      const dot = create("li", i === index ? "current" : i < opened ? "passed" : "");
      dot.setAttribute("aria-label", item.name + (i === index ? ", current" : i < opened ? ", opened" : ", sealed"));
      dots.append(dot);
    });

    const next = () => {
      setProgress(Math.max(opened, index + 1));
      navigate(stages[index + 1]?.id || "delivered");
    };
    const renderStage = index < 3 ? window.renderClue : window.renderKeepsake;
    cleanup = renderStage(stage.id, main.querySelector(".interaction"), config, next);
    document.title = stage.name + " · Postmarked";
  }

  function delivered() {
    const panel = create("section", "completion");
    const title = create("h1", "", "Merry Christmas!");
    title.tabIndex = -1;
    const actions = create("div", "completion-actions");
    actions.append(
      button("button", "Back to my envelopes", () => navigate("home")),
      button("button secondary", "Replay from the start", () => {
        setProgress(0);
        navigate(stages[0].id);
      })
    );
    panel.append(stamp(stages[4], "done-stamp"), title, create("p", "closing", config.closingLine), actions);
    main.append(panel);
    document.title = "Delivered · Postmarked";
  }

  function render() {
    if (cleanup) cleanup();
    cleanup = undefined;
    main.replaceChildren();
    const id = location.hash.slice(1);
    const index = stages.findIndex(stage => stage.id === id);
    if (index >= 0 && index <= opened) envelope(index);
    else if (id === "delivered" && opened === stages.length) delivered();
    else cover();
    // A fragment change is an in-page navigation. Announce the new heading to keyboard users.
    if (!firstRender) main.querySelector("h1").focus({ preventScroll: true });
    window.scrollTo(0, 0);
    firstRender = false;
  }

  document.getElementById("home").addEventListener("click", () => navigate("home"));
  document.querySelector(".skip-link").addEventListener("click", event => {
    event.preventDefault();
    main.focus();
    main.scrollIntoView({ block: "start" });
  });
  window.addEventListener("hashchange", render);
  render();
})();
