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
    question: 'What can a model learn from imperfect labels? We study how disagreement between models can reveal annotation errors and help correct them.',
    paperId: 'paper-learning',
    href: '#paper-learning'
  },
  {
    title: 'New deep learning approaches',
    illustration: 'deep-learning.svg',
    question: 'How can a network incorporate what we know about a physical system? We explore architectures that bring differential equations into the learning process.',
    paperId: 'SafariRAS26',
    href: '/publications#SafariRAS26'
  },
  {
    title: 'Optimal control',
    illustration: 'control.webp',
    question: 'How should a control change over time to guide a dynamical system along its best feasible trajectory?',
    paperId: 'paper-control',
    href: '#paper-control'
  },
  {
    title: 'Numerical methods',
    illustration: 'numerical.webp',
    question: 'How can we turn a differential equation into a finite computation that preserves the features of its solution?',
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
        <p class="lede">We study how neural networks learn to represent visual information and how optimization shapes what they learn.</p>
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
      <AppTextLink href="/publications">Browse all publications</AppTextLink>
    </div>
    <div id="featured-list"></div>
  </div></section>

  <section id="people" class="section wrap" aria-labelledby="people-title">
    <div class="section-heading people-heading"><h2 id="people-title">Current members</h2><AppTextLink href="/people">View member profiles <span aria-hidden="true">→</span></AppTextLink></div>
    <LabView view="home" @loaded="cataloguePapers = $event.papers" />
  </section>

  <section id="contact" class="contact" aria-labelledby="contact-title"><div class="wrap contact-layout">
    <div><p class="role">Tehran, Iran</p><h2 id="contact-title">Get in touch</h2><p>Interested in graduate research or a collaboration? Write to Mostafa Shamsi with the question you’d like to explore.</p></div>
    <AppButton variant="light" href="mailto:m_shamsi@aut.ac.ir">m_shamsi@aut.ac.ir</AppButton>
  </div></section>
</main>
</template>
