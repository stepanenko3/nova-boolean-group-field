import IndexField from './components/IndexField.vue'
import DetailField from './components/DetailField.vue'
import FormField from './components/FormField.vue'
import FilterField from './components/FilterField.vue'

Nova.booting((app, store) => {
    app.component('index-nova-boolean-group-field', IndexField)
    app.component('detail-nova-boolean-group-field', DetailField)
    app.component('form-nova-boolean-group-field', FormField)
    app.component('filter-nova-boolean-group-field', FilterField)
})
