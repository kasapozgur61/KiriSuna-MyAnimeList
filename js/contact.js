/* ==========================================================================
   KiriSuna-MyAnimeList | İletişim Sayfası Form Doğrulama ve Taslak Yönetimi
   preventDefault, alan bazlı hata mesajları, localStorage taslak ve geçmiş.
   ========================================================================== */

(function () {
  'use strict';

  const DRAFT_KEY = 'kirisuna_contact_draft_v1';
  const MESSAGES_KEY = 'kirisuna_contact_messages_v1';

  const TOPIC_LABELS = {
    oneri: 'Yeni Özellik Önerisi',
    hata: 'Hata / Sorun Bildirimi',
    anime: 'Anime Tavsiyesi',
    diger: 'Diğer'
  };

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message || '';
    if (input) input.classList.toggle('is-invalid', Boolean(message));
  }

  function loadMessages() {
    try {
      const raw = localStorage.getItem(MESSAGES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveMessages(list) {
    try {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(list.slice(0, 10)));
    } catch (err) {
      // Depolama doluysa sessizce geç
    }
  }

  function renderSentMessages() {
    const container = document.getElementById('sentMessagesList');
    if (!container) return;

    window.KiriSunaUI.clearElement(container);
    const messages = loadMessages();

    if (!messages.length) {
      const empty = document.createElement('p');
      empty.className = 'muted-text';
      empty.textContent = 'Henüz gönderilmiş mesaj bulunmuyor.';
      container.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    messages.forEach((msg) => {
      const item = document.createElement('article');
      item.className = 'sent-message-item';

      const head = document.createElement('div');
      head.className = 'sent-message-head';

      const topicSpan = document.createElement('strong');
      topicSpan.textContent = TOPIC_LABELS[msg.topic] || 'Genel';

      const dateSpan = document.createElement('span');
      dateSpan.textContent = new Date(msg.createdAt).toLocaleString('tr-TR');

      head.appendChild(topicSpan);
      head.appendChild(dateSpan);

      const sender = document.createElement('p');
      sender.className = 'muted-text';
      sender.textContent = msg.name + ' (' + msg.email + ')';

      const body = document.createElement('p');
      body.className = 'sent-message-body';
      body.textContent = msg.message;

      item.appendChild(head);
      item.appendChild(sender);
      item.appendChild(body);
      fragment.appendChild(item);
    });

    container.appendChild(fragment);
  }

  function initContactForm() {
    const form = document.getElementById('contactForm');
    const nameInput = document.getElementById('contactName');
    const emailInput = document.getElementById('contactEmail');
    const topicSelect = document.getElementById('contactTopic');
    const messageInput = document.getElementById('contactMessage');
    const charCounter = document.getElementById('messageCharCounter');
    const draftStatus = document.getElementById('draftStatus');
    const feedback = document.getElementById('contactFeedback');
    const clearDraftBtn = document.getElementById('clearDraftBtn');

    if (!form) return;

    function updateCounter() {
      if (charCounter && messageInput) {
        charCounter.textContent = messageInput.value.length + ' / 1000';
      }
    }

    function saveDraft() {
      const draft = {
        name: nameInput.value,
        email: emailInput.value,
        topic: topicSelect.value,
        message: messageInput.value
      };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        if (draftStatus) draftStatus.textContent = 'Taslak otomatik olarak kaydedildi.';
      } catch (err) {
        // Sessizce geç
      }
    }

    function restoreDraft() {
      try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw);
          if (draft.name) nameInput.value = draft.name;
          if (draft.email) emailInput.value = draft.email;
          if (draft.topic) topicSelect.value = draft.topic;
          if (draft.message) messageInput.value = draft.message;
          if (draftStatus && (draft.name || draft.message)) {
            draftStatus.textContent = 'Önceki taslağınız geri yüklendi.';
          }
          updateCounter();
          return;
        }
      } catch (err) {
        // Taslak okunamadıysa devam et
      }

      /* Taslak yoksa giriş yapmış kullanıcının bilgilerini öneri olarak doldur */
      const user = window.KiriSunaAuth.getCurrentUser();
      if (user) {
        if (!nameInput.value) nameInput.value = user.displayName || '';
        if (!emailInput.value) emailInput.value = user.email || '';
      }
      updateCounter();
    }

    [nameInput, emailInput, topicSelect, messageInput].forEach((field) => {
      if (!field) return;
      field.addEventListener('input', () => {
        updateCounter();
        saveDraft();
      });
      field.addEventListener('change', saveDraft);
    });

    if (clearDraftBtn) {
      clearDraftBtn.addEventListener('click', () => {
        localStorage.removeItem(DRAFT_KEY);
        form.reset();
        updateCounter();
        setFieldError('contactName', 'contactNameError', '');
        setFieldError('contactEmail', 'contactEmailError', '');
        setFieldError('contactTopic', 'contactTopicError', '');
        setFieldError('contactMessage', 'contactMessageError', '');
        if (feedback) {
          feedback.textContent = '';
          feedback.className = 'form-feedback';
        }
        if (draftStatus) draftStatus.textContent = 'Taslak temizlendi.';
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (feedback) {
        feedback.textContent = '';
        feedback.className = 'form-feedback';
      }

      const nameVal = nameInput.value.trim();
      const emailVal = emailInput.value.trim();
      const topicVal = topicSelect.value;
      const messageVal = messageInput.value.trim();
      let isValid = true;

      if (nameVal.length < 3) {
        setFieldError('contactName', 'contactNameError', 'Ad soyad en az 3 karakter olmalıdır.');
        isValid = false;
      } else {
        setFieldError('contactName', 'contactNameError', '');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setFieldError('contactEmail', 'contactEmailError', 'Lütfen geçerli bir e-posta adresi girin.');
        isValid = false;
      } else {
        setFieldError('contactEmail', 'contactEmailError', '');
      }

      if (!topicVal) {
        setFieldError('contactTopic', 'contactTopicError', 'Lütfen bir konu seçiniz.');
        isValid = false;
      } else {
        setFieldError('contactTopic', 'contactTopicError', '');
      }

      if (messageVal.length < 15) {
        setFieldError('contactMessage', 'contactMessageError', 'Mesajınız en az 15 karakter uzunluğunda olmalıdır.');
        isValid = false;
      } else {
        setFieldError('contactMessage', 'contactMessageError', '');
      }

      if (!isValid) {
        if (feedback) {
          feedback.textContent = 'Lütfen formdaki eksik veya hatalı alanları düzeltin.';
          feedback.className = 'form-feedback is-error';
        }
        return;
      }

      const messages = loadMessages();
      messages.unshift({
        name: nameVal,
        email: emailVal,
        topic: topicVal,
        message: messageVal,
        createdAt: new Date().toISOString()
      });
      saveMessages(messages);
      localStorage.removeItem(DRAFT_KEY);

      form.reset();
      updateCounter();
      renderSentMessages();

      if (feedback) {
        feedback.textContent = 'Mesajınız başarıyla alındı! Geri bildiriminiz için teşekkür ederiz.';
        feedback.className = 'form-feedback is-success';
      }
      if (draftStatus) draftStatus.textContent = 'Mesaj gönderildi ve taslak temizlendi.';
      window.KiriSunaUI.showToast('Mesajınız başarıyla gönderildi!', 'success');
    });

    restoreDraft();
    renderSentMessages();
  }

  document.addEventListener('DOMContentLoaded', initContactForm);
})();
