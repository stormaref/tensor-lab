<script setup>
import { ref } from 'vue';
import '@fontsource/stix-two-text/latin-400.css';
import '@fontsource/stix-two-text/latin-400-italic.css';
import AppButton from '../components/ui/AppButton.vue';
import AppTextLink from '../components/ui/AppTextLink.vue';
import LandscapePlot from '../components/LandscapePlot.vue';
import ResearchCard from '../components/ResearchCard.vue';
import LabView from './LabView.vue';

const cataloguePapers = ref([]);
const areas = [
  {
    "id": "learning",
    "title": "Reliable machine learning",
    "question": "When training labels contain errors, can disagreement between models help us identify and correct them?"
  },
  {
    "id": "control",
    "title": "Optimal control",
    "question": "How should a control change over time to guide a dynamical system along its best feasible trajectory?"
  },
  {
    "id": "numerical",
    "title": "Numerical methods",
    "question": "How can we turn a differential equation into a finite computation that preserves the features of its solution?"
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

  <section id="research" class="section wrap" aria-labelledby="research-title">
    <div class="section-heading"><h2 id="research-title">Research areas</h2></div>
    <div class="cards">
      <ResearchCard v-for="area in areas" :key="area.id" :area="area" :has-paper="cataloguePapers.some(p => p.id === 'paper-' + area.id)" />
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
