(function () {
    'use strict';

    document.addEventListener('click', function (event) {
        var target = event.target;

        if (! (target instanceof Element)) {
            return;
        }

        var button = target.closest('.pm-button');

        if (! button) {
            return;
        }

        button.classList.add('is-active');

        window.setTimeout(function () {
            button.classList.remove('is-active');
        }, 120);
    });
}());
