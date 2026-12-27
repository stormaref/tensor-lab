<script>
import AppTextLink from './ui/AppTextLink.vue';
import ProfileLinkIcon from './ProfileLinkIcon.vue';
import { memberProfileUrl, profileLinkIcon } from '../utils/profileLinks.js';
export default {
  components: { AppTextLink, ProfileLinkIcon },
  props: {
    person: { type: Object, required: true },
    papers: { type: Array, required: true },
    personal: Boolean,
    compact: Boolean
  },
  methods: {
    memberProfileUrl,
    profileLinkIcon,
    useDefaultPortrait(event) {
      const image = event.currentTarget;
      if (image.getAttribute('src') !== '/assets/default-avatar.webp') {
        image.src = '/assets/default-avatar.webp';
      }
    }
  },
  computed: {
    portraitUrl() {
      const photo = this.person.photo || '/assets/default-avatar.webp';
      return photo.startsWith('assets/') ? '/' + photo : photo;
    },
    initials() {
      const names = this.person.name.trim().split(/\s+/);
      return [names[0], ...(names.length > 1 ? names.slice(-1) : [])].map(word => [...word][0]).join('');
    },
    publications() {
      const normalize = name => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
      const member = normalize(this.person.name);
      return this.papers.filter(paper => (paper.authors || '').split(/[,;]|\s+and\s+/i)
        .some(author => normalize(author) === member)).sort((a, b) => b.year - a.year);
    },
    selected() {
      return (this.person.featured || []).map(id => this.papers.find(paper => paper.id === id)).filter(Boolean);
    }
  }
};
</script>

<template>
<article v-if="personal" class="member-page">
  <header class="member-title">
    <p class="role">{{person.role}}<template v-if="!person.current"> · Former member</template></p>
    <h1>{{person.name}}</h1>
    <p v-if="person.intro" class="member-intro">{{person.intro}}</p>
  </header>
  <aside class="member-contact" :aria-label="person.name + ' profile links'">
    <img v-if="!portraitUrl.endsWith('/default-avatar.webp')" class="member-photo" :src="portraitUrl" alt="" @error="useDefaultPortrait">
    <div v-else class="member-monogram" aria-hidden="true">{{initials}}</div>
    <div v-if="person.links?.length" class="member-links">
      <AppTextLink v-for="link in person.links" :key="link.url" :href="link.url" class="profile-link">
        <ProfileLinkIcon :icon="profileLinkIcon(link)" />{{link.label}}
      </AppTextLink>
    </div>
  </aside>
  <div class="member-writing">
    <section v-if="person.bio && person.bio !== person.intro" class="biography">
      <h2>Biography</h2><p v-for="(paragraph, i) in person.bio.split(/\n\s*\n/)" :key="i">{{paragraph}}</p>
    </section>
    <section v-if="person.teaching"><h2>Teaching and supervision</h2><p>{{person.teaching}}</p></section>
    <section v-if="publications.length">
      <h2>Publications</h2>
      <ol class="member-publications">
        <li v-for="paper in publications" :key="paper.id">
          <span class="year">{{paper.year}}</span>
          <div><h3><a :href="paper.url || paper.doi || '/publications#' + paper.id">{{paper.title}}</a></h3>
          <p>{{paper.authors}}</p><p v-if="paper.venue">{{paper.venue}}</p></div>
        </li>
      </ol>
    </section>
  </div>
</article>
<article v-else :id="compact ? undefined : person.id" :class="{profile: !compact}">
      <header class="member-heading">
        <div class="portrait"><img :key="person.photo" :src="portraitUrl" width="88" height="88" alt="" loading="lazy" @error="useDefaultPortrait"></div>
        <div><p class="role">{{person.role}}</p>
          <component :is="compact ? 'h3' : 'h2'"><a :href="memberProfileUrl(person.id)">{{person.name}}</a></component>
        </div>
      </header>
      <component :is="compact ? 'div' : 'section'" class="profile-body">
        <p v-if="person.intro || person.bio">{{person.intro || person.bio}}</p>
        <AppTextLink v-if="compact && selected.length" class="member-paper" :href="'/publications#'+selected[0].id">Read selected research</AppTextLink>
        <div class="links"><AppTextLink v-for="(link,i) in person.links" :key="i" :href="link.url" class="profile-link">
          <ProfileLinkIcon :icon="profileLinkIcon(link)" />{{ link.label }}
        </AppTextLink></div>
        <template v-if="!compact && selected.length"><h3>Selected publications</h3><ul>
          <li v-for="paper in selected" :key="paper.id"><a :href="'/publications#'+paper.id">{{paper.title}}</a></li>
        </ul></template>
      </component>
    </article>
</template>
