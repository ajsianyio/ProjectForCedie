(() => {
  "use strict";

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(label, className, handler) {
    const control = element("button", className, label);
    control.type = "button";
    control.addEventListener("click", handler);
    return control;
  }

  function hiddenArt(node) {
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  function captionedControl(className, text, content) {
    const label = element("label", className);
    label.append(element("span", "ks-sr", text), content);
    return label;
  }

  function time(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    const whole = Math.floor(Math.max(seconds, 0));
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  }

  function cassette() {
    const tape = hiddenArt(element("div", "ks-tape"));
    const face = element("div", "ks-tape-face");
    const label = element("div", "ks-tape-label");
    label.append(element("span", "ks-side", "A"), element("span", "ks-mix", "A music for you"));
    const window = element("div", "ks-tape-window");
    window.append(element("i", "ks-reel"), element("i", "ks-film"), element("i", "ks-reel"));
    face.append(label, window);
    tape.append(face, element("div", "ks-head"));
    return tape;
  }

  function renderVoice(area, config, next) {
    const panel = element("section", "ks-panel ks-voice");
    const tape = cassette();
    const audio = element("audio");
    audio.preload = "metadata";
    const controls = element("div", "ks-transport");
    const play = button("Play note", "ks-play", async () => {
      if (!audio.paused) {
        audio.pause();
        return;
      }
      try {
        await audio.play();
      } catch (error) {
        if (error.name !== "AbortError" && !disposed) reportError();
      }
    });
    const scrub = element("input", "ks-scrub");
    scrub.type = "range";
    scrub.min = "0";
    scrub.max = "1";
    scrub.step = "0.1";
    scrub.value = "0";
    scrub.disabled = true;
    scrub.addEventListener("input", () => {
      if (Number.isFinite(audio.duration)) audio.currentTime = Number(scrub.value);
    });
    const clock = element("span", "ks-time", "0:00 / 0:00");
    clock.setAttribute("aria-hidden", "true");
    controls.append(play, captionedControl("ks-track", "Playback position", scrub), clock);
    const transcript = element("details", "ks-transcript");
    transcript.append(element("summary", "", "Read the transcript"), element("p", "", config.voiceTranscript));
    const status = element("p", "ks-status");
    status.setAttribute("role", "status");
    const actions = element("div", "ks-actions");
    actions.append(button("Open the letter", "button", next));
    panel.append(tape, audio, controls, status, transcript, actions);
    area.append(panel);
    let disposed = false;

    function syncClock() {
      const available = Number.isFinite(audio.duration) && audio.duration > 0;
      scrub.disabled = !available;
      if (available) {
        scrub.max = String(audio.duration);
        scrub.value = String(audio.currentTime);
      }
      clock.textContent = time(audio.currentTime) + " / " + time(audio.duration);
      scrub.setAttribute("aria-valuetext", time(audio.currentTime) + " of " + time(audio.duration));
    }

    function syncPlayback() {
      const playing = !audio.paused && !audio.ended;
      tape.classList.toggle("is-playing", playing);
      play.classList.toggle("is-playing", playing);
      play.textContent = playing ? "Pause" : "Play note";
    }

    function reportError() {
      if (disposed) return;
      audio.pause();
      play.disabled = true;
      scrub.disabled = true;
      status.textContent = "The recording is unavailable. You can read the note below.";
      transcript.open = true;
    }

    ["loadedmetadata", "durationchange", "timeupdate"].forEach(name => audio.addEventListener(name, syncClock));
    ["play", "pause", "ended"].forEach(name => audio.addEventListener(name, syncPlayback));
    audio.addEventListener("error", reportError);
    if (config.voiceFile) audio.src = config.voiceFile;
    else reportError();

    return () => {
      disposed = true;
      audio.pause();
      audio.removeEventListener("error", reportError);
      audio.removeAttribute("src");
      audio.load();
    };
  }

  function renderLetter(area, config, next) {
    const panel = element("section", "ks-panel ks-mail");
    const mail = button("", "ks-envelope", openLetter);
    mail.setAttribute("aria-label", "Break the seal and read the letter");
    const front = hiddenArt(element("span", "ks-envelope-front"));
    const flap = element("span", "ks-flap");
    const seal = element("span", "ks-seal", "♥");
    front.append(flap, seal);
    mail.append(front, element("span", "ks-envelope-tag", "Break the seal"));
    panel.append(mail);
    area.append(panel);

    function openLetter() {
      const paper = element("article", "ks-letter");
      const greeting = element("h3", "ks-greeting", config.letterGreeting);
      greeting.tabIndex = -1;
      paper.append(greeting);
      config.letterParagraphs.forEach(paragraph => paper.append(element("p", "", paragraph)));
      paper.append(element("p", "ks-signature", config.signature));
      const actions = element("div", "ks-actions");
      actions.append(button("Unwrap the surprise", "button", next));
      panel.replaceChildren(paper, actions);
      greeting.focus({ preventScroll: true });
    }
  }

  function renderGift(area, config, next) {
    const panel = element("section", "ks-panel ks-gift");
    const dispenser = element("div", "ks-dispenser");
    const win = element("div", "ks-ticket-window");
    const reel = element("div", "ks-ticket-roll");
    reel.setAttribute("aria-hidden", "true");
    const options = config.prizes.filter(Boolean);
    const choices = options.length ? options : [config.giftTitle];
    const ticketBefore = element("span", "ks-ticket-edge");
    const current = element("span", "ks-ticket-current", choices[0]);
    const ticketAfter = element("span", "ks-ticket-edge");
    reel.append(ticketBefore, current, ticketAfter);
    win.append(reel);
    const caption = element("span", "ks-machine-label", "Gift draw");
    const trim = element("div", "ks-machine-trim");
    trim.append(element("i"), caption, element("i"));
    dispenser.append(trim, win, hiddenArt(element("div", "ks-machine-slot")));
    const actions = element("div", "ks-actions");
    const spin = button("Draw a gift ticket", "button", draw);
    const result = element("div", "ks-result");
    const announcement = element("p", "ks-sr");
    announcement.setAttribute("role", "status");
    panel.append(dispenser, announcement, result, actions);
    actions.append(spin);
    area.append(panel);
    let timer = null;
    let count = 0;
    let started = false;

    function finish() {
      dispenser.classList.remove("is-spinning");
      dispenser.classList.add("is-delivered");
      current.textContent = config.giftTitle;
      caption.textContent = "Your gift";
      announcement.textContent = "Your gift is " + config.giftTitle + ".";
      const title = element("h3", "ks-prize-title", config.giftTitle);
      title.tabIndex = -1;
      if (config.giftPhoto) {
        const giftPhoto = element("img", "ks-gift-photo");
        giftPhoto.alt = config.giftPhotoAlt || "";
        giftPhoto.src = config.giftPhoto;
        result.append(giftPhoto);
      }
      result.append(title, element("p", "", config.giftMessage));
      actions.replaceChildren(button("Turn over the postcard", "button", next));
      title.focus({ preventScroll: true });
    }

    function tick() {
      current.textContent = choices[count % choices.length];
      count += 1;
      if (count >= 11) timer = setTimeout(finish, 240);
      else timer = setTimeout(tick, 60 + count * 13);
    }

    function draw() {
      if (started) return;
      started = true;
      spin.disabled = true;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        finish();
        return;
      }
      spin.textContent = "Drawing…";
      announcement.textContent = "Drawing your gift ticket.";
      dispenser.classList.add("is-spinning");
      tick();
    }

    return () => clearTimeout(timer);
  }

  window.renderKeepsake = (stage, area, config, next) => {
    const render = { voice: renderVoice, letter: renderLetter, gift: renderGift }[stage];
    return render(area, config, next);
  };
})();
