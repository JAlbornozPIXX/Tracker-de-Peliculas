import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { StarRatingInput } from '@/modules/movies/components/star-rating-input';

let mounted: ReactTestRenderer | null = null;

function render(value: number | null) {
  const onChange = jest.fn();
  act(() => {
    mounted = create(<StarRatingInput value={value} onChange={onChange} />);
  });
  return { renderer: mounted!, onChange };
}

// El control que TalkBack recorre como deslizante.
function slider(renderer: ReactTestRenderer) {
  return renderer.root.find(
    (node) => node.props.accessibilityRole === 'adjustable' && typeof node.props.onAccessibilityAction === 'function'
  );
}

function perform(renderer: ReactTestRenderer, actionName: string) {
  act(() => slider(renderer).props.onAccessibilityAction({ nativeEvent: { actionName } }));
}

afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
});

describe('StarRatingInput con TalkBack', () => {
  it('activar una estrella pone esa cantidad entera (no hay posición del toque)', () => {
    const { renderer, onChange } = render(null);
    const fourth = renderer.root.findAll(
      (node) =>
        node.props.accessibilityLabel === 'Calificar 4 de 5 estrellas' && typeof node.props.onPress === 'function'
    )[0];

    act(() => fourth.props.onPress({ nativeEvent: {} }));

    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('anuncia la nota actual en palabras', () => {
    const { renderer } = render(3.75);

    expect(slider(renderer).props.accessibilityValue).toEqual({ text: '3,75 de 5 estrellas' });
  });

  it('subir y bajar cambian de a un cuarto, sin pasarse ni borrar la nota', () => {
    const { renderer, onChange } = render(5);
    perform(renderer, 'increment');
    expect(onChange).toHaveBeenLastCalledWith(5);
    perform(renderer, 'decrement');
    expect(onChange).toHaveBeenLastCalledWith(4.75);

    const lowest = render(0.25);
    perform(lowest.renderer, 'decrement');
    expect(lowest.onChange).toHaveBeenLastCalledWith(0.25);

    const empty = render(null);
    perform(empty.renderer, 'decrement');
    expect(empty.onChange).not.toHaveBeenCalled();
    perform(empty.renderer, 'increment');
    expect(empty.onChange).toHaveBeenLastCalledWith(0.25);
  });

  it('el menú de acciones pone estrellas enteras o quita la calificación', () => {
    const { renderer, onChange } = render(2);

    perform(renderer, 'stars-5');
    expect(onChange).toHaveBeenLastCalledWith(5);
    perform(renderer, 'clear');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
