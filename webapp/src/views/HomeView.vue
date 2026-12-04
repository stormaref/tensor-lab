<script setup>
import { ref } from 'vue';
import AppButton from '../components/ui/AppButton.vue';
import AppTextLink from '../components/ui/AppTextLink.vue';
import LandscapePlot from '../components/LandscapePlot.vue';
import LabView from './LabView.vue';

const cataloguePapers = ref([]);
const interests = [
  {
    title: 'Weak supervision',
    illustration: 'learning.webp',
    question: 'Can disagreement between models reveal mislabeled examples?',
    paperId: 'paper-learning',
    href: '#paper-learning'
  },
  {
    title: 'New deep learning approaches',
    illustration: 'deep-learning.svg',
    question: 'How can differential equations guide neural network design?',
    paperId: 'SafariRAS26',
    href: '/publications#SafariRAS26'
  },
  {
    title: 'Optimal control',
    illustration: 'control.webp',
    question: 'Which controls steer a system along its best feasible trajectory?',
    paperId: 'paper-control',
    href: '#paper-control'
  },
  {
    title: 'Numerical methods',
    illustration: 'numerical.webp',
    question: 'Which features of a solution survive discretization?',
    paperId: 'paper-numerical',
    href: '#paper-numerical'
  }
];
</script>

<template>
<main id="main">
  <section class="hero" aria-labelledby="title">
    <div class="wrap hero-layout">
      <div class="intro">
        <p class="affiliation">Amirkabir University of Technology</p>
        <h1 id="title">AI and<br><em>optimization.</em></h1>
        <p class="lede">We study how optimization shapes what neural networks see and learn.</p>
        <div class="actions"><AppButton variant="primary" href="#research">Explore research <span aria-hidden="true">↓</span></AppButton><AppTextLink href="/publications">Browse publications <span aria-hidden="true">→</span></AppTextLink></div>
      </div>
      <LandscapePlot />
    </div>
  </section>

  <section id="research" class="section wrap research" aria-labelledby="research-title">
    <h2 id="research-title">Research interests</h2>
    <div class="research-list">
      <article v-for="interest in interests" :key="interest.title">
        <img class="research-figure" :src="'/assets/' + interest.illustration" width="660" height="240" alt="" loading="lazy">
        <h3>{{ interest.title }}</h3>
        <p>{{ interest.question }}</p>
        <AppTextLink v-if="cataloguePapers.some(p => p.id === interest.paperId)" :href="interest.href"
          :aria-label="'Related paper on ' + interest.title">Related paper <span aria-hidden="true">→</span></AppTextLink>
      </article>
    </div>
  </section>

  <section id="publications" class="library" aria-labelledby="papers-title"><div class="wrap section">
    <div class="section-heading"><h2 id="papers-title">Selected publications</h2>
      <AppTextLink href="/publications">All publications</AppTextLink>
    </div>
    <div id="featured-list"></div>
  </div></section>

  <section id="people" class="section wrap" aria-labelledby="people-title">
    <div class="section-heading people-heading"><h2 id="people-title">Current members</h2><AppTextLink href="/people">All members <span aria-hidden="true">→</span></AppTextLink></div>
    <LabView view="home" @loaded="cataloguePapers = $event.papers" />
  </section>

  <section id="contact" class="contact" aria-labelledby="contact-title"><div class="wrap contact-layout">
    <div><p class="role">Tehran, Iran</p><h2 id="contact-title">Get in touch</h2><p>Contact Mostafa Shamsi about graduate research or collaborations.</p></div>
    <AppButton variant="light" href="mailto:m_shamsi@aut.ac.ir">m_shamsi@aut.ac.ir</AppButton>
  </div></section>
</main>
</template>
