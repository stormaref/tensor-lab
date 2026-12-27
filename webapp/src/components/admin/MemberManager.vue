<template>
<section>
    <template v-if="!editing"><div class="people-heading"><h2>Members</h2><AppButton id="add-member" variant="primary" :disabled="busy" @click="edit(null)">Add member</AppButton></div>
      <p v-if="!site.people.length">No members yet.</p>
      <article v-for="p in site.people" :key="p.id" class="admin-row">
        <div class="admin-member"><a :href="memberProfileUrl(p.id)"><strong>{{p.name}}</strong></a><p>{{p.role}}</p></div>
        <span class="member-status" :class="{ current: p.current }">{{ p.current ? 'Current member' : 'Former member' }}</span>
        <div class="member-actions">
          <AdminActionButton action="edit" :id="'edit-'+p.id" :label="'Edit '+p.name" :disabled="busy" @click="edit(p)" />
          <AdminActionButton action="remove" :id="'remove-'+p.id" :label="'Remove '+p.name" :disabled="busy" @click="confirmRemoval(p)" />
        </div>
        <div v-if="remove?.id===p.id" class="confirm" role="group" aria-labelledby="confirm-question"><p id="confirm-question">Remove {{p.name}} from the lab directory?</p><AppButton class="destructive" :disabled="busy" @click="deletePerson">{{ busy ? 'Removing…' : 'Confirm removal' }}</AppButton> <AppButton id="cancel-removal" :disabled="busy" @click="cancelRemoval">Cancel</AppButton></div>
      </article>
      <AppButton v-if="error" @click="run(refresh)">Reload directory</AppButton>
    </template>
    <form v-else class="admin-form" @submit.prevent="save"><h2>{{editing.id?'Edit member':'Add member'}}</h2>
      <fieldset :disabled="busy"><AppTextField id="member-name" label="Name" required maxlength="150" v-model.trim="editing.name" /><AppTextField label="Role" required maxlength="120" v-model.trim="editing.role" placeholder="PhD student" />
      <AppSelect label="Status" v-model="editing.current"><option :value="true">Current member</option><option :value="false">Former member</option></AppSelect>
      <PortraitEditor v-model="editing.photo" :run="run" />
      <div class="people-heading"><h3>Public profile</h3><a v-if="editing.id" :href="memberProfileUrl(editing.id)" target="_blank" rel="noopener">View profile ↗</a></div>
      <AppTextField label="Short introduction" multiline v-model.trim="editing.intro" maxlength="600" rows="2" />
      <AppTextField label="About this person" placeholder="Write about their background, research interests, and current work." multiline v-model.trim="editing.bio" maxlength="5000" rows="7" />
      <AppTextField label="Teaching and supervision" multiline v-model.trim="editing.teaching" maxlength="5000" rows="4" placeholder="Courses taught, teaching assistantships, or supervision. Include the institution and term where relevant." />
      <h3>Social and profile links</h3><div v-for="(link,i) in editing.links" :key="i" class="link-editor">
        <AppTextField :id="'link-label-'+i" label="Label" v-model.trim="link.label" required maxlength="80" placeholder="LinkedIn" /><AppTextField :id="'link-url-'+i" label="URL" v-model.trim="link.url" type="url" required maxlength="1800" placeholder="https://" />
        <AdminActionButton action="remove" :label="'Remove link ' + (i + 1) + (link.label ? ' (' + link.label + ')' : '')" @click="editing.links.splice(i,1)" /></div>
      <div class="add-profile-link">
        <AppSelect label="Link to add" v-model="linkPreset" :disabled="editing.links.length>=20">
          <option v-for="preset in profileLinkPresets" :key="preset.icon" :value="preset.label">{{ preset.label }}</option>
          <option value="">Custom link</option>
        </AppSelect>
        <AppButton type="button" :disabled="editing.links.length>=20" @click="addLink">Add link</AppButton>
      </div>
      <div class="links"><AppButton variant="primary" type="submit">{{ busy ? 'Saving…' : 'Save member' }}</AppButton><AppButton type="button" @click="cancelEdit">Cancel</AppButton></div></fieldset>
    </form>
  </section>
</template>

<script setup>
import AppButton from '../ui/AppButton.vue';
import AdminActionButton from './AdminActionButton.vue';
import AppSelect from '../ui/AppSelect.vue';
import AppTextField from '../ui/AppTextField.vue';
import PortraitEditor from './PortraitEditor.vue';
import { nextTick, ref } from 'vue';
import { memberProfileUrl, profileLinkPresets } from '../../utils/profileLinks.js';

const props = defineProps({
  site: { type: Object, required: true },
  busy: Boolean,
  api: { type: Object, required: true },
  run: { type: Function, required: true },
  refresh: { type: Function, required: true },
  error: String
});
const editing = ref(null);
const remove = ref(null);
const linkPreset = ref(profileLinkPresets[0].label);

function addLink() {
  const index = editing.value.links.length;
  editing.value.links.push({ label: linkPreset.value, url: '' });
  focusControl((linkPreset.value ? 'link-url-' : 'link-label-') + index);
}

async function focusControl(id) {
  await nextTick();
  document.getElementById(id)?.focus();
}

function edit(person) {
  linkPreset.value = profileLinkPresets[0].label;
  editing.value = person ? JSON.parse(JSON.stringify(person)) : {
    name: '', role: '', intro: '', bio: '', photo: '', current: true, links: []
  };
  remove.value = null;
  focusControl('member-name');
}

function confirmRemoval(person) {
  remove.value = person;
  focusControl('cancel-removal');
}

function cancelRemoval() {
  const id = remove.value.id;
  remove.value = null;
  focusControl('remove-' + id);
}

async function cancelEdit() {
  const id = editing.value.id;
  editing.value = null;
  await props.run(props.refresh);
  focusControl(id ? 'edit-' + id : 'add-member');
}

async function save() {
  const member = editing.value;
  await props.run(async () => {
    await props.api.saveMember(member);
    editing.value = null;
    await props.refresh();
    return member.name + ' saved.';
  });
  if (!editing.value) focusControl(member.id ? 'edit-' + member.id : 'add-member');
}

async function deletePerson() {
  await props.run(async () => {
    const member = remove.value;
    await props.api.removeMember(member);
    remove.value = null;
    await props.refresh();
    return member.name + ' removed.';
  });
  if (!remove.value) focusControl('add-member');
}
</script>
