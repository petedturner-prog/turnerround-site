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


  var bar = document.getElementById("sticky-direct");
  if (bar && "IntersectionObserver" in window) {
    var targets = [document.getElementById("book-direct"), document.querySelector("footer")].filter(Boolean);
    var visible = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
      bar.classList.toggle("is-hidden", visible.size > 0);
    }, { threshold: 0 });
    targets.forEach(function (t) { io.observe(t); });
  }

  var av = document.getElementById("avail");
  if (av) {
    var grid = document.getElementById("avail-grid");
    var title = document.getElementById("avail-title");
    var prevB = document.getElementById("avail-prev");
    var nextB = document.getElementById("avail-next");
    var hint = document.getElementById("avail-hint");
    var upd = document.getElementById("avail-updated");
    var booked = {};
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var iso = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
    var now = new Date(); var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var first = new Date(today.getFullYear(), today.getMonth(), 1);
    var last = new Date(today.getFullYear(), today.getMonth() + 12, 1);
    var view = new Date(first);
    var checkIn = null, checkOut = null;
    var months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

    function isBooked(d) { return !!booked[iso(d)]; }
    function rangeFree(a, b) { for (var d = new Date(a); d < b; d.setDate(d.getDate() + 1)) { if (isBooked(d)) return false; } return true; }
    function setField(id, v) { var el = document.getElementById(id); if (el) { el.value = v; el.dispatchEvent(new Event("change")); } }

    function render() {
      grid.innerHTML = "";
      title.textContent = months[view.getMonth()] + " " + view.getFullYear();
      prevB.disabled = view <= first;
      nextB.disabled = new Date(view.getFullYear(), view.getMonth() + 1, 1) >= last;
      ["Mo","Tu","We","Th","Fr","Sa","Su"].forEach(function (n) { var s = document.createElement("div"); s.className = "dow"; s.textContent = n; grid.appendChild(s); });
      var offset = (view.getDay() + 6) % 7;
      for (var i = 0; i < offset; i++) { var e = document.createElement("span"); e.className = "day empty"; grid.appendChild(e); }
      var days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      for (var n = 1; n <= days; n++) {
        var d = new Date(view.getFullYear(), view.getMonth(), n);
        var b = document.createElement("button"); b.type = "button"; b.className = "day"; b.textContent = n;
        b.dataset.date = iso(d);
        var label = d.toDateString();
        if (d < today) { b.classList.add("past"); b.disabled = true; label += ", past"; }
        else if (isBooked(d)) {
          b.classList.add("booked"); label += ", booked";
          // a booked night can still be a check-out day for a stay that ends that morning
          if (checkIn && !checkOut && d > checkIn && rangeFree(checkIn, d)) { b.classList.add("checkout-ok"); }
          else { b.disabled = true; }
        } else { label += ", available"; }
        if (checkIn && iso(d) === iso(checkIn)) b.classList.add("sel");
        if (checkOut && iso(d) === iso(checkOut)) b.classList.add("sel");
        if (checkIn && checkOut && d > checkIn && d < checkOut) b.classList.add("in-range");
        b.setAttribute("aria-label", label);
        grid.appendChild(b);
      }
    }

    grid.addEventListener("click", function (e) {
      var b = e.target.closest("button.day"); if (!b || b.disabled) return;
      var p = b.dataset.date.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2]);
      if (!checkIn || checkOut || d <= checkIn) {
        if (isBooked(d)) return;
        checkIn = d; checkOut = null;
        setField("arrival", iso(d)); setField("departure", "");
        hint.textContent = "Now tap your check-out date.";
      } else if (rangeFree(checkIn, d)) {
        checkOut = d;
        setField("departure", iso(d));
        var nights = Math.round((checkOut - checkIn) / 86400000);
        hint.textContent = nights + (nights === 1 ? " night" : " nights") + " selected and added to the form below. Tap a date to start again.";
      } else {
        hint.textContent = "Those dates include booked nights. Please choose a check-out date before the next booking.";
        return;
      }
      render();
    });
    prevB.addEventListener("click", function () { view.setMonth(view.getMonth() - 1); render(); });
    nextB.addEventListener("click", function () { view.setMonth(view.getMonth() + 1); render(); });

    fetch("availability.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        (data.booked || []).forEach(function (r) {
          var s = r.start.split("-"), e = r.end.split("-");
          for (var d = new Date(+s[0], +s[1] - 1, +s[2]), end = new Date(+e[0], +e[1] - 1, +e[2]); d < end; d.setDate(d.getDate() + 1)) booked[iso(d)] = true;
        });
        if (data.updated) {
          var u = new Date(data.updated);
          upd.textContent = "Updated " + u.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }) + " (UK time). Dates are confirmed when we reply.";
        }
        render();
      })
      .catch(function () {
        av.classList.add("unavailable");
        hint.textContent = "The availability calendar isn’t available right now. Send us your dates and we’ll confirm them personally.";
      });
  }
})();
