$(function () {

  // Get the form.
  var form = $('#contact-form');

  // ── Modal helpers ───────────────────────────────────────────
  function showModal(type, title, subtitle, actionLabel) {
    var modal = $('#contact-modal');
    var icon  = type === 'success'
      ? '<i class="ti ti-check"></i>'
      : '<i class="ti ti-alert-triangle"></i>';

    $('#modal-icon').attr('class', 'modal-icon ' + type).html(icon);
    $('#modal-title').text(title);
    $('#modal-subtitle').text(subtitle);
    $('#modal-action').attr('class', 'modal-action-btn ' + type).text(actionLabel);
    modal.css('display', 'flex');
  }

  function closeModal() {
    $('#contact-modal').css('display', 'none');
  }

  // Close on X button, action button, or backdrop click
  $('#modal-close, #modal-action').on('click', closeModal);
  $('#contact-modal').on('click', function (e) {
    if ($(e.target).is('#contact-modal')) closeModal();
  });

  // Close on Escape key
  $(document).on('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  // ── Form submit ─────────────────────────────────────────────
  $(form).submit(function (e) {
    e.preventDefault();

    // Disable button to prevent double-submit
    var submitBtn = $(form).find('button[type="submit"]');
    submitBtn.prop('disabled', true).text('Sending...');

    // Serialize standard fields
    var formData = $(form).serialize();

    // Collect checked interest checkboxes (not captured by serialize)
    var interests = [];
    $(form).find('input[type="checkbox"]:checked').each(function () {
      interests.push($(this).attr('id'));
    });
    if (interests.length) {
      formData += '&interests=' + interests.join(',');
    }

    $.ajax({
      type: 'POST',
      url: 'http://localhost:5000/api/contact',
      data: formData,
      dataType: 'json',
    })
    .done(function (response) {
      showModal(
        'success',
        'Message sent!',
        "Thanks for reaching out. I'll get back to you within 24–48 hours.",
        '← Back to site'
      );
      // Clear the form
      $('#contact-form input[type="text"], #contact-form input[type="email"], #contact-form textarea').val('');
      $('#contact-form input[type="checkbox"]').prop('checked', false);
      $('.contact-category-btn').removeClass('active');
    })
    .fail(function (data) {
      var msg = (data.responseJSON && data.responseJSON.message)
        ? data.responseJSON.message
        : 'Oops! An error occurred. Please try again.';
      showModal(
        'error',
        'Something went wrong',
        msg,
        '↺ Try again'
      );
    })
    .always(function () {
      // Re-enable the submit button
      submitBtn.prop('disabled', false).html('<span><i>Send Message</i></span>');
    });
  });

});