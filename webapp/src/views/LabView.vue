<script>
import PublicationEntry from "../components/PublicationEntry.vue";
import { nextTick } from 'vue';
import MemberProfile from '../components/MemberProfile.vue';
import PublicationCatalogue from '../components/PublicationCatalogue.vue';
import { getSite } from '../services/api.js';

export default {
  components: { MemberProfile, PublicationCatalogue, PublicationEntry },
  props: { view: {type: String, required: true} },
  data: () => ({site: null, error: ''}),
    computed:{
      featuredGroups(){
        return Object.entries(this.site.groups).map(([id,title])=>({id,title,papers:this.site.papers.filter(p=>p.group===id && ['paper-learning','paper-numerical','paper-control'].includes(p.id))})).filter(group=>group.papers.length);
      },
      current(){return this.site.people.filter(p=>p.current);},
      former(){return this.site.people.filter(p=>!p.current);}
    },
  methods: {
    async load() {
      this.error = '';
      try {
        this.site = await getSite();
        await nextTick();
        if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
      } catch {
        this.error = 'Could not load the lab directory and publications.';
      }
    }
  },
  mounted() { this.load(); }
};
</script>

<template>
<div v-if="error" role="alert">{{error}} <button class="text-link plain" @click="load">Try again</button></div>
      <p v-else-if="!site" role="status">Loading…</p>
      <PublicationCatalogue v-else-if="view==='publications'" :papers="site.papers" :groups="site.groups"></PublicationCatalogue>
      <template v-else>
        <teleport v-if="view==='home'" to="#featured-list">
          <section class="publication-topic" v-for="group in featuredGroups" :key="group.id"><h3>{{group.title}}</h3>
            <ol class="papers"><PublicationEntry v-for="p in group.papers" :key="p.id" :paper="p" featured /></ol>
          </section>
        </teleport>
        <div :class="{members:view==='home'}"><MemberProfile v-for="p in current" :key="p.id" :person="p" :papers="site.papers" :compact="view==='home'"></MemberProfile></div>
        <p v-if="!current.length">No current members listed.</p>
        <template v-if="view==='people' && former.length"><h2 class="former-heading">Former members</h2>
          <MemberProfile v-for="p in former" :key="p.id" :person="p" :papers="site.papers"></MemberProfile></template>
      </template>
</template>
