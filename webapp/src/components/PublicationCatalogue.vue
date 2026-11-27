<script>
import PublicationEntry from "./PublicationEntry.vue";
export default {
  components: { PublicationEntry },
  props: {papers: {type: Array, required: true}, groups: {type: Object, required: true}},
    data:()=>({area:'',method:''}),
    computed:{
      areas(){return [...new Set(this.papers.flatMap(p=>p.areas))].sort();},
      methods(){return [...new Set(this.papers.flatMap(p=>p.methods))].sort();},
      matches(){return this.papers.filter(p=>(!this.area||p.areas.includes(this.area))&&(!this.method||p.methods.includes(this.method)));},
      sections(){return Object.entries(this.groups).map(([id,title])=>({id,title,rows:this.matches.filter(p=>p.group===id).sort((a,b)=>b.year-a.year)})).filter(s=>s.rows.length);}
    }
};
</script>

<template>
<form class="paper-filters" @submit.prevent @reset.prevent="area='';method=''">
      <label>Research area<select v-model="area"><option value="">All areas</option><option v-for="a in areas" :key="a">{{a}}</option></select></label>
      <label>Topic or method<select v-model="method"><option value="">All topics and methods</option><option v-for="m in methods" :key="m">{{m}}</option></select></label>
      <button type="reset" class="reset-filters" :disabled="!area&&!method">Clear filters</button><output id="publication-count" aria-live="polite">{{matches.length ? matches.length+' '+(matches.length===1?'paper':'papers') : 'No papers match these tags.'}}</output>
    </form>
    <div class="catalogue-layout">
      <nav class="topic-index" aria-label="Publication topics"><a v-for="s in sections" :href="'#'+s.id" :key="s.id">{{s.title}}</a></nav>
      <div><section class="catalogue-topic" v-for="s in sections" :id="s.id" :key="s.id"><h2>{{s.title}}</h2>
        <ol class="papers"><PublicationEntry v-for="p in s.rows" :key="p.id" :paper="p" /></ol></section></div>
    </div>
</template>
