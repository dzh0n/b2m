$(function () {
  const $mobileMenu = $('.mobile-menu');

  $mobileMenu.on('click', 'nav a', () => $mobileMenu.prop('open', false));
  $mobileMenu.on('keydown', event => {
    if (event.key === 'Escape' && $mobileMenu.prop('open')) {
      $mobileMenu.prop('open', false).find('summary').trigger('focus');
    }
  });

  const $services = $('#services');
  const $tabs = $services.find('[role="tab"]');
  const $panels = $services.find('[role="tabpanel"]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const $creativePanel = $('#service-creative');
  const $creativeStatus = $creativePanel.find('.creative-case-status');
  const carouselSpeed = 420;
  let creativeSwiper;

  function updateCreativePage(swiper) {
    $(swiper.slides).each((index, slide) => {
      const active = index === swiper.activeIndex;
      $(slide).attr('aria-hidden', active ? 'false' : 'true').prop('inert', !active);
    });
    $creativeStatus.text(`Страница кейсов ${swiper.realIndex + 1} из ${swiper.slides.length}`);
  }

  function showCreativeCases() {
    if (creativeSwiper) {
      creativeSwiper.update();
      return;
    }

    creativeSwiper = new Swiper('#creative-cases', {
      loop: true,
      speed: reducedMotion.matches ? 0 : carouselSpeed,
      grabCursor: true,
      navigation: {
        nextEl: $creativePanel.find('[data-case-step="next"]')[0],
        prevEl: $creativePanel.find('[data-case-step="previous"]')[0],
      },
      a11y: {
        prevSlideMessage: 'Предыдущая страница кейсов',
        nextSlideMessage: 'Следующая страница кейсов',
        slideLabelMessage: '{{index}} из {{slidesLength}}',
        wrapperLiveRegion: false,
      },
      on: {
        init: updateCreativePage,
        slideChange: updateCreativePage,
        loopFix: updateCreativePage,
      },
    });
  }

  $(reducedMotion).on('change', () => {
    if (creativeSwiper) creativeSwiper.params.speed = reducedMotion.matches ? 0 : carouselSpeed;
  });

  function selectServiceTab(tab) {
    $tabs.attr({ 'aria-selected': 'false', tabindex: '-1' });
    $(tab).attr({ 'aria-selected': 'true', tabindex: '0' });
    $panels.prop('hidden', true);
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    $(panel).prop('hidden', false);
    if (panel === $creativePanel[0]) showCreativeCases();
  }

  $tabs.on('click', event => selectServiceTab(event.currentTarget));
  $('[data-service-tab]').on('click', function () {
    selectServiceTab(document.getElementById(this.dataset.serviceTab));
  });
  $tabs.on('keydown', event => {
    const index = $tabs.index(event.currentTarget);
    const next = {
      ArrowLeft: (index - 1 + $tabs.length) % $tabs.length,
      ArrowRight: (index + 1) % $tabs.length,
      Home: 0,
      End: $tabs.length - 1,
    }[event.key];

    if (next === undefined) return;

    event.preventDefault();
    const tab = $tabs.get(next);
    selectServiceTab(tab);
    tab.focus();
  });

  const $reviews = $('#reviews');
  $reviews.find('.review-card:nth-child(3n)').addClass('review-card--gradient');
  const reviewsCarousel = new Swiper('#reviews-carousel', {
    loop: true,
    slidesPerView: 'auto',
    spaceBetween: 10,
    speed: reducedMotion.matches ? 0 : carouselSpeed,
    grabCursor: true,
    navigation: {
      nextEl: $reviews.find('[data-review-step="next"]')[0],
      prevEl: $reviews.find('[data-review-step="previous"]')[0],
    },
    a11y: {
      prevSlideMessage: 'Предыдущий отзыв',
      nextSlideMessage: 'Следующий отзыв',
      slideLabelMessage: 'Отзыв {{index}} из {{slidesLength}}',
      scrollOnFocus: false,
    },
  });

  const reviewVisibility = new IntersectionObserver(entries => {
    entries.forEach(({ target, intersectionRatio }) => {
      target.inert = intersectionRatio < 0.1;
    });
  }, { root: reviewsCarousel.el, threshold: 0.1 });
  reviewsCarousel.slides.forEach(slide => reviewVisibility.observe(slide));

  $(reducedMotion).on('change', () => {
    reviewsCarousel.params.speed = reducedMotion.matches ? 0 : carouselSpeed;
  });

  const $reviewDialog = $('#review-dialog');
  const reviewDialog = $reviewDialog[0];
  const $reviewQuote = $reviewDialog.find('.review-dialog__quote');
  const $reviewAuthor = $reviewDialog.find('.review-dialog__author');

  $reviews.on('click', '.review-card__more', function () {
    const $card = $(this).closest('.review-card');
    const template = this.dataset.reviewTemplate && document.getElementById(this.dataset.reviewTemplate);
    const content = template
      ? template.content.cloneNode(true)
      : $card.find('.review-card__quote p').clone();
    $reviewQuote.empty().append(content);
    $reviewAuthor.text($card.find('.review-card__author').text());

    reviewDialog.showModal();
    reviewDialog.scrollTop = 0;
  });

  $reviewDialog.on('click', event => {
    if (event.target !== reviewDialog) return;
    const { left, top, right, bottom } = reviewDialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      reviewDialog.close();
    }
  });

  function setupMarquees(section) {
    const speed = 30;
    let visible = false;
    let frameId = 0;
    let lastTime = 0;

    const rows = $(section).find('[data-direction]').map(function () {
      const $strip = $(this);
      const $list = $strip.find('ul').first();
      const $copies = $list.clone().add($list.clone()).attr('aria-hidden', 'true');
      $list.after($copies);

      const row = {
        strip: this,
        list: $list[0],
        $copies,
        direction: $strip.attr('data-direction') === 'left' ? 1 : -1,
        cycle: 0,
        position: 0,
        start: null,
        pointerInside: false,
        focused: false,
      };

      $strip.on('pointerenter pointerleave', event => {
        row.pointerInside = event.type === 'pointerenter';
      });
      $strip.on('focusin focusout', event => {
        row.focused = event.type === 'focusin';
      });

      return row;
    }).get();

    function moveRows(time) {
      const elapsed = lastTime ? Math.min(time - lastTime, 50) : 0;
      lastTime = time;

      rows.forEach(row => {
        if (!row.cycle || row.pointerInside || row.focused) {
          row.position = row.strip.scrollLeft;
          return;
        }

        row.position += row.direction * speed * elapsed / 1000;
        row.position = ((row.position % row.cycle) + row.cycle) % row.cycle;
        row.strip.scrollLeft = row.position;
      });

      frameId = requestAnimationFrame(moveRows);
    }

    function updateMotion() {
      if (!visible || reducedMotion.matches || document.hidden || !rows.some(row => row.cycle > 0)) {
        cancelAnimationFrame(frameId);
        frameId = 0;
        return;
      }

      if (!frameId) {
        rows.forEach(row => { row.position = row.strip.scrollLeft; });
        lastTime = 0;
        frameId = requestAnimationFrame(moveRows);
      }
    }

    function measureRows() {
      rows.forEach(row => {
        const copy = row.$copies[0];
        const copyBounds = copy.getBoundingClientRect();
        row.cycle = copyBounds.width ? copyBounds.left - row.list.getBoundingClientRect().left : 0;
        const start = Number.parseFloat($(row.strip).css('--marquee-start'));
        if (Number.isFinite(start) && start !== row.start) {
          row.strip.scrollLeft = start;
          row.start = start;
        }
        row.position = row.strip.scrollLeft;
      });
    }

    function syncMotionPreference() {
      rows.forEach(row => row.$copies.prop('hidden', reducedMotion.matches));
      updateLayout();
    }

    function updateLayout() {
      measureRows();
      updateMotion();
    }

    const resizeObserver = new ResizeObserver(updateLayout);
    rows.forEach(row => {
      resizeObserver.observe(row.list);
      resizeObserver.observe(row.strip);
    });

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    }).observe(section);

    $(document).on('visibilitychange', updateMotion);
    $(reducedMotion).on('change', syncMotionPreference);
    syncMotionPreference();
  }

  $('.audience, .clients').each((_, section) => setupMarquees(section));
});
