<template>
  <div>
    <AInput v-model:value="value" :placeholder="placeholder" @input="emit('onChange', value)">
    <template #addonBefore>
      <button class="icon-trigger" type="button" aria-label="选择图标" @click="openPicker">
        <component :is="resolveIcon(value) || icons.AppstoreOutlined" />
      </button>
    </template>
    </AInput>

    <AModal v-model:open="modal" title="选择图标" :width="800">
      <AInput v-model:value="iconName" placeholder="请输入图标名称" />
      <ul v-if="filteredIcons.length" class="icon-list">
        <li v-for="icon in filteredIcons" :key="icon">
          <button class="icon-option" type="button" @click="selectedIcon(icon)">
            <component :is="resolveIcon(icon)" />
            <span>{{ icon }}</span>
          </button>
        </li>
      </ul>
      <p v-else class="empty-icons">没有找到匹配的图标</p>
      <template #footer>
        <AButton @click="modal = false">取消</AButton>
      </template>
    </AModal>
  </div>
</template>

<script setup lang="ts">
import { Input as AInput, Modal as AModal, Button as AButton } from "ant-design-vue";

import { icons, loadIcons, resolveIcon } from "./icons";
import { computed, ref, watch } from "vue";

defineOptions({ name: "compIcons" });

const props = withDefaults(defineProps<{ data?: string; placeholder?: string }>(), {
  data: "",
  placeholder: "",
});
const emit = defineEmits<{ onChange: [name: string] }>();
const value = ref(props.data);
const modal = ref(false);
const iconName = ref("");

watch(() => props.data, (name) => value.value = name);

const filteredIcons = computed(() => {
  const query: string = iconName.value.trim().toLowerCase();

  const iconNames = Object.keys(icons.value).filter(name => name.endsWith("Outlined"));
  return query ? iconNames.filter((name) => name.toLowerCase().includes(query)) : iconNames;
});

function openPicker(): void {
  void loadIcons();
  iconName.value = "";
  modal.value = true;
}

function selectedIcon(name: string): void {
  value.value = name;
  modal.value = false;
  emit("onChange", name);
}
</script>

<style scoped>
.icon-trigger,
.icon-option {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.icon-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  max-height: 450px;
  margin-top: 16px;
  overflow-y: auto;
  list-style: none;
}

.icon-option {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  text-align: left;
}

.icon-option:hover,
.icon-option:focus-visible {
  background: #f0f5ff;
}

.empty-icons {
  margin-top: 16px;
}
</style>
