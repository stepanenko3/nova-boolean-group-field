<template>
    <div :class="`text-${field.textAlign}`">
        <Dropdown>
            <!-- Nova 5 has no DropdownTrigger: its own BooleanGroup index field uses a link Button. -->
            <Button variant="link">{{ __("View") }}</Button>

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
import { Button } from "laravel-nova-ui";
import { visibleOptions } from "../support/options.js";

export default {
    components: { Button },

    props: ["resourceName", "field"],

    computed: {
        options() {
            return visibleOptions(this.field);
        },
    },
};
</script>
