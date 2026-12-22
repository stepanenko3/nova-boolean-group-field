<template>
    <div :class="`text-${field.textAlign}`">
        <Dropdown>
            <DropdownTrigger
                class="text-gray-500 inline-flex items-center cursor-pointer"
                :show-arrow="false"
            >
                <span class="link-default font-bold">{{ __("View") }}</span>
            </DropdownTrigger>

            <template #menu>
                <DropdownMenu width="auto">
                    <ul v-if="options.length > 0" class="max-w-xxs space-y-2 py-3 px-4">
                        <li
                            v-for="option in options"
                            :key="option.name"
                            :class="option.checked ? 'text-green-500' : 'text-red-500'"
                            class="flex items-center rounded-full font-bold text-sm leading-tight space-x-2"
                        >
                            <IconBoolean class="flex-none" :value="option.checked" />
                            <span class="ml-1">{{ option.label }}</span>
                        </li>
                    </ul>
                    <span v-else class="block py-3 px-4">{{ field.noValueText }}</span>
                </DropdownMenu>
            </template>
        </Dropdown>
    </div>
</template>

<script>
import { visibleOptions } from "../support/options.js";

export default {
    props: ["resourceName", "field"],

    computed: {
        options() {
            return visibleOptions(this.field);
        },
    },
};
</script>
