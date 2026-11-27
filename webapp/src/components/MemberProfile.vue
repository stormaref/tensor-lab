<script>
import AppTextLink from './ui/AppTextLink.vue';
export default {
  components: { AppTextLink },
  props: {
    person: { type: Object, required: true },
    papers: { type: Array, required: true },
    compact: Boolean
  },
  methods: {
    useDefaultPortrait(event) {
      const image = event.currentTarget;
      if (image.getAttribute('src') !== '/assets/default-avatar.webp') {
        image.src = '/assets/default-avatar.webp';
      }
    }
  },
  computed: {
    selected() {
      return this.person.featured.map(id => this.papers.find(paper => paper.id === id)).filter(Boolean);
    }
  }
};
</script>

<template>
<article :id="compact ? undefined : person.id" :class="{profile: !compact}">
      <header class="member-heading">
        <div class="portrait"><img :key="person.photo" :src="person.photo || '/assets/default-avatar.webp'" width="88" height="88" alt="" loading="lazy" @error="useDefaultPortrait"></div>
        <div><p class="role">{{person.role}}</p>
          <h3 v-if="compact"><a :href="'people.html#'+person.id">{{person.name}}</a></h3>
          <h2 v-else>{{person.name}}</h2>
        </div>
      </header>
      <component :is="compact ? 'div' : 'section'" class="profile-body">
        <p>{{compact ? person.intro || person.bio : person.bio || person.intro}}</p>
        <AppTextLink v-if="compact && selected.length" class="member-paper" :href="'publications.html#'+selected[0].id">Read selected research</AppTextLink>
        <div class="links"><AppTextLink v-for="(link,i) in person.links" :key="i" :href="link.url">{{link.label}}</AppTextLink></div>
        <template v-if="!compact && selected.length"><h3>Selected publications</h3><ul>
          <li v-for="paper in selected" :key="paper.id"><a :href="'publications.html#'+paper.id">{{paper.title}}</a></li>
        </ul></template>
      </component>
    </article>
</template>
