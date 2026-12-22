<?php

namespace Stepanenko3\NovaBooleanGroup\Tests;

use Illuminate\Http\Request;
use Laravel\Nova\Events\ServingNova;
use Laravel\Nova\Fields\Filters\BooleanGroupFilter;
use Laravel\Nova\Http\Requests\NovaRequest;
use Laravel\Nova\Nova;
use PHPUnit\Framework\Attributes\Test;
use Stepanenko3\NovaBooleanGroup\BooleanGroup;
use stdClass;

class BooleanGroupTest extends TestCase
{
    #[Test]
    public function it_registers_the_built_script_when_nova_is_served(): void
    {
        event(new ServingNova(Request::create('/nova')));

        $this->assertFileExists(Nova::$scripts['nova-boolean-group-field']);
    }

    #[Test]
    public function options_keep_their_order_and_names_are_strings(): void
    {
        // #3: sorted options stay sorted; #4: numeric keys (IDs) must not become JSON numbers.
        $options = [2021 => 'Red', 15 => 'Blue', 3 => 'Green'];

        $field = BooleanGroup::make('Variant')->options($options)->jsonSerialize();

        $this->assertSame([
            ['label' => 'Red', 'name' => '2021'],
            ['label' => 'Blue', 'name' => '15'],
            ['label' => 'Green', 'name' => '3'],
        ], $field['options']);
        $this->assertStringContainsString('"name":"2021"', json_encode($field));
    }

    #[Test]
    public function list_options_use_the_label_as_name_and_nested_options_are_grouped(): void
    {
        $this->assertSame(
            [['label' => '2020', 'name' => '2020'], ['label' => '2019', 'name' => '2019']],
            BooleanGroup::make('Years')->options(array_reverse(['2019', '2020']))->options,
        );

        $this->assertSame(
            [
                ['label' => 'Read', 'name' => 'posts.read'],
                ['label' => 'Write', 'name' => 'posts.write'],
                ['label' => 'Admin', 'name' => 'admin'],
            ],
            BooleanGroup::make('Permissions')->options([
                'posts' => ['read' => 'Read', 'write' => 'Write'],
                'admin' => 'Admin',
            ])->options,
        );
    }

    #[Test]
    public function options_accept_a_closure_and_a_collection_but_do_not_call_other_callables(): void
    {
        $this->assertSame(
            [['label' => 'A', 'name' => 'a']],
            BooleanGroup::make('X')->options(fn () => collect(['a' => 'A']))->options,
        );

        // ['Str', 'upper'] is a list of two options, not a callable to run.
        $this->assertSame(
            [['label' => 'Str', 'name' => 'Str'], ['label' => 'upper', 'name' => 'upper']],
            BooleanGroup::make('X')->options(['Str', 'upper'])->options,
        );
    }

    #[Test]
    public function it_serializes_display_settings(): void
    {
        $field = BooleanGroup::make('X')->hideFalseValues()->noValueText('Nothing')->jsonSerialize();

        $this->assertSame([], $field['options']);
        $this->assertTrue($field['hideFalseValues']);
        $this->assertFalse($field['hideTrueValues']);
        $this->assertSame('Nothing', $field['noValueText']);
    }

    #[Test]
    public function it_fills_the_model_from_json_or_an_array(): void
    {
        $field = BooleanGroup::make('Variant')->options(['15' => 'Blue']);

        $model = new stdClass();
        $field->fill(NovaRequest::create('/', 'POST', ['variant' => '{"15":true}']), $model);
        $this->assertSame([15 => true], $model->variant);

        $field->fill(NovaRequest::create('/', 'POST', ['variant' => ['15' => false]]), $model);
        $this->assertSame([15 => false], $model->variant);
    }

    #[Test]
    public function it_filters_with_nova_s_boolean_group_filter(): void
    {
        $field = BooleanGroup::make('Variant')->options([15 => 'Blue']);

        $this->assertInstanceOf(BooleanGroupFilter::class, $field->resolveFilter(NovaRequest::create('/')));
        $this->assertSame([['label' => 'Blue', 'value' => '15']], $field->serializeForFilter()['options']->all());
    }

    #[Test]
    public function it_supports_dependent_fields(): void
    {
        // Nova 5's Field has no dependsOn(): the field must use SupportsDependentFields.
        $field = BooleanGroup::make('Variant')->dependsOn('type', fn () => null);

        $this->assertInstanceOf(BooleanGroup::class, $field);
        $this->assertCount(1, $field->fieldDependencies);
    }
}
