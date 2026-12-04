(function () {
  var gallery = document.getElementById("gallery");
  var lightbox = document.getElementById("lightbox");
  if (gallery && lightbox) {
    var links = Array.prototype.slice.call(gallery.querySelectorAll("a[data-full]"));
    var img = lightbox.querySelector("img");
    var caption = lightbox.querySelector("p");
    var index = 0;

    function show(i) {
      index = (i + links.length) % links.length;
      var a = links[index];
      var thumb = a.querySelector("img");
      img.src = a.getAttribute("data-full");
      img.alt = thumb ? thumb.alt : "";
      caption.textContent = a.getAttribute("data-caption") || "";
    }
    function openAt(i) {
      show(i);
      lightbox.hidden = false;
      lightbox.classList.add("open");
      document.body.style.overflow = "hidden";
    }
    function close() {
      lightbox.classList.remove("open");
      lightbox.hidden = true;
      img.src = "";
      document.body.style.overflow = "";
    }

    links.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        openAt(i);
      });
    });
    lightbox.querySelector(".lb-close").addEventListener("click", close);
    lightbox.querySelector(".lb-prev").addEventListener("click", function () { show(index - 1); });
    lightbox.querySelector(".lb-next").addEventListener("click", function () { show(index + 1); });
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) close();
    });
    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    });
  }

  var form = document.getElementById("enquiry-form");
  var statusEl = document.getElementById("form-status");
  var submitBtn = document.getElementById("enquiry-submit");
  var fallback = document.getElementById("mailto-fallback");

  function setStatus(type, text) {
    statusEl.className = "form-status " + type;
    statusEl.textContent = text;
  }

  function field(name) {
    var el = form.elements[name];
    return el ? String(el.value || "").trim() : "";
  }

  function buildMailto() {
    var subject = "Turners Escape direct booking enquiry";
    var lines = [
      "Name: " + field("name"),
      "Email: " + field("email"),
      "Phone: " + (field("phone") || "(not given)"),
      "Arrival: " + field("arrival"),
      "Departure: " + field("departure"),
      "Number of guests: " + field("guests"),
      "",
      "Message:",
      field("message") || "(none)"
    ];
    return "mailto:turnerroundltd@gmail.com?subject=" +
      encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
  }

  function updateFallback() {
    if (fallback && form) fallback.setAttribute("href", buildMailto());
  }

  if (form) {
    ["name", "email", "phone", "arrival", "departure", "guests", "message"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", updateFallback);
      if (el) el.addEventListener("change", updateFallback);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.botcheck && form.botcheck.checked) {
        setStatus("ok", "Thank you. Your enquiry has been sent.");
        return;
      }
      if (!field("name") || !field("email") || !field("arrival") || !field("departure") || !field("guests")) {
        setStatus("err", "Please fill in your name, email, dates and number of guests.");
        return;
      }
      if (field("departure") <= field("arrival")) {
        setStatus("err", "Please choose a departure date after your arrival date.");
        return;
      }

      var accessKey = (form.elements.access_key && form.elements.access_key.value) || "";
      var href = buildMailto();
      updateFallback();

      if (!accessKey) {
        window.location.href = href;
        setStatus("ok", "Your email app should open with the enquiry ready to send. If it doesn’t, use the email link below.");
        return;
      }

      submitBtn.disabled = true;
      var data = new FormData(form);
      data.set("from_name", "Turners Escape website");
      data.set("subject", "Turners Escape direct booking enquiry");
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: data
      })
        .then(function (res) { return res.json().then(function (json) { return { ok: res.ok, json: json }; }); })
        .then(function (result) {
          if (result.json && result.json.success) {
            form.reset();
            updateFallback();
            setStatus("ok", "Thank you. Your enquiry has been sent and we’ll reply personally.");
          } else {
            var msg = (result.json && result.json.message) || "The form could not be sent.";
            setStatus("err", msg + " You can email us instead using the link below.");
            window.location.href = href;
          }
        })
        .catch(function () {
          setStatus("err", "The form could not be sent just now. Your email app should open with the enquiry ready to send, or use the link below.");
          window.location.href = href;
        })
        .finally(function () {
          submitBtn.disabled = false;
        });
    });
  }
  var copyBtn = document.getElementById("copy-address");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var el = document.getElementById("property-address");
      var text = el ? el.textContent.replace(/\s+/g, " ").trim() : "";
      var note = document.getElementById("copy-status");
      function ok() {
        if (note) {
          note.textContent = "Address copied.";
          note.classList.add("show");
        }
        copyBtn.textContent = "Address copied";
        setTimeout(function () { copyBtn.textContent = "Copy address"; }, 2000);
      }
      function fail() {
        if (note) {
          note.textContent = "Copy wasn’t available. The address is selected so you can copy it yourself.";
          note.classList.add("show");
        }
        var range = document.createRange();
        range.selectNodeContents(el);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok).catch(fail);
      } else {
        fail();
      }
    });
  }

  var ribbons = document.querySelectorAll(".photo-ribbon");
  ribbons.forEach(function (ribbon) {
    function pause() { ribbon.classList.add("is-paused"); }
    function resume() { ribbon.classList.remove("is-paused"); }
    ribbon.addEventListener("touchstart", pause, { passive: true });
    ribbon.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch" || e.pointerType === "pen") pause();
    });
    ribbon.addEventListener("touchend", resume);
    ribbon.addEventListener("touchcancel", resume);
    ribbon.addEventListener("pointerup", resume);
    ribbon.addEventListener("pointercancel", resume);
  });
})();
