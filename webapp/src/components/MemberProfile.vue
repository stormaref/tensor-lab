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
    selected() {
      return (this.person.featured || []).map(id => this.papers.find(paper => paper.id === id)).filter(Boolean);
    }
  }
};
</script>

<template>
<article :id="compact ? undefined : person.id" :class="{profile: !compact, 'personal-profile': personal}">
      <header class="member-heading">
        <div class="portrait"><img :key="person.photo" :src="portraitUrl" width="88" height="88" alt="" loading="lazy" @error="useDefaultPortrait"></div>
        <div><p class="role">{{person.role}}<template v-if="personal && !person.current"> · Former member</template></p>
          <h1 v-if="personal">{{person.name}}</h1>
          <component v-else :is="compact ? 'h3' : 'h2'"><a :href="memberProfileUrl(person.id)">{{person.name}}</a></component>
        </div>
      </header>
      <component :is="compact ? 'div' : 'section'" class="profile-body">
        <p v-if="person.intro || (!personal && person.bio)">{{person.intro || person.bio}}</p>
        <section v-if="personal && person.bio && person.bio !== person.intro" class="biography">
          <h2>About</h2><p>{{person.bio}}</p>
        </section>
        <AppTextLink v-if="compact && selected.length" class="member-paper" :href="'/publications#'+selected[0].id">Read selected research</AppTextLink>
        <div class="links"><AppTextLink v-for="(link,i) in person.links" :key="i" :href="link.url" class="profile-link">
          <ProfileLinkIcon :icon="profileLinkIcon(link)" />{{ link.label }}
        </AppTextLink></div>
        <template v-if="!compact && selected.length"><component :is="personal ? 'h2' : 'h3'">Selected publications</component><ul>
          <li v-for="paper in selected" :key="paper.id"><a :href="'/publications#'+paper.id">{{paper.title}}</a></li>
        </ul></template>
      </component>
    </article>
</template>
