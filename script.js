// Loader
    window.addEventListener('load', () => {
      setTimeout(() => {
        document.getElementById('loader').classList.add('hidden');
        setTimeout(() => document.getElementById('loader').remove(), 900);
        initTyped();
      }, 1600);
    });

    // Typed.js
    function initTyped() {
      new Typed('#typed-el', {
        strings: [
          'BUETian.',
          'Web Developer.',
          'Science Educator.',
          'Challenge Seeker.',
          'Problem Solver.',
          'Biomedical Engineer.'
        ],
        loop: true,
        typeSpeed: 80,
        backSpeed: 40,
        backDelay: 2000,
      });
    }

    // Custom cursor
    const cursor = document.getElementById('cursor');
    const follower = document.getElementById('cursor-follower');
    let mx = 0, my = 0, fx = 0, fy = 0;
    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      cursor.style.left = mx + 'px';
      cursor.style.top = my + 'px';
    });
    function animFollower() {
      fx += (mx - fx) * 0.12;
      fy += (my - fy) * 0.12;
      follower.style.left = fx + 'px';
      follower.style.top = fy + 'px';
      requestAnimationFrame(animFollower);
    }
    animFollower();
    document.querySelectorAll('a, button').forEach(el => {
      el.addEventListener('mouseenter', () => {
        cursor.style.transform = 'translate(-50%,-50%) scale(2)';
        cursor.style.background = 'var(--rust)';
        follower.style.opacity = '0';
      });
      el.addEventListener('mouseleave', () => {
        cursor.style.transform = 'translate(-50%,-50%) scale(1)';
        cursor.style.background = 'var(--ink)';
        follower.style.opacity = '1';
      });
    });

    // Nav scroll
    window.addEventListener('scroll', () => {
      document.getElementById('nav').classList.toggle('scrolled', window.scrollY > 50);
    });

    // Mobile nav
    function toggleMobileNav() {
      document.getElementById('mobile-nav').classList.toggle('open');
    }
    function closeMobileNav() {
      document.getElementById('mobile-nav').classList.remove('open');
    }

    // Scroll reveal
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

    // Skill bars animation
    const skillObs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.querySelectorAll('.skill-bar-fill').forEach(bar => bar.classList.add('animated'));
        }
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('.about-skills').forEach(el => skillObs.observe(el));

    // GitHub Projects
    async function loadProjects() {
      const grid = document.getElementById('projects-grid');
      try {
        const res = await fetch('https://api.github.com/users/NahiarAbeer/repos?sort=updated&per_page=12');
        const repos = await res.json();
        if (!Array.isArray(repos) || repos.length === 0) throw new Error('No repos');

        grid.innerHTML = '';
        repos.forEach((repo, i) => {
          const card = document.createElement('div');
          card.className = 'project-card reveal' + (i % 3 > 0 ? ' reveal-delay-' + (i % 3) : '');

          const langColors = { JavaScript: '#f7df1e', Python: '#3776ab', HTML: '#e34f26', CSS: '#1572b6', 'C++': '#00599c', C: '#a8b9cc', PHP: '#777bb4' };
          const lang = repo.language || 'Code';

          card.innerHTML = `
            <div class="project-card-top">
              <span class="project-lang">${lang}</span>
              <div class="project-links">
                ${repo.homepage ? `<a href="${repo.homepage}" target="_blank" class="project-link">Live ↗</a>` : ''}
                <a href="${repo.html_url}" target="_blank" class="project-link">Source ↗</a>
              </div>
            </div>
            <div class="project-name">${repo.name.replace(/-/g,' ')}</div>
            <p class="project-desc">${repo.description || 'A project by Nahiar Abeer.'}</p>
            ${repo.stargazers_count > 0 ? `<div class="project-stars">★ ${repo.stargazers_count}</div>` : ''}
          `;
          grid.appendChild(card);
          setTimeout(() => observer.observe(card), 50);
        });
      } catch (err) {
        grid.innerHTML = `<div class="projects-loading" style="font-style:normal; font-size:0.85rem; color:var(--ink-muted);">Could not load projects. <a href="https://github.com/NahiarAbeer" target="_blank" style="color:var(--rust);">View on GitHub →</a></div>`;
      }
    }
    loadProjects();