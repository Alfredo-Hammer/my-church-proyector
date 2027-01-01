// Sustituto de react-native para probar las pantallas del celular en jsdom: lo
// justo para dibujarlas y tocarlas. No reproduce el diseño ni el desplazamiento.
import React, {forwardRef, useImperativeHandle} from "react";

export const StyleSheet = {create: (x) => x};
export const Keyboard = {dismiss() {}};
export const View = ({children}) => <div>{children}</div>;
export const Text = ({children}) => <span>{children}</span>;
export const ActivityIndicator = () => <span role="progressbar" />;
export const Pressable = ({children, onPress, disabled, accessibilityState, accessibilityLabel}) => (
  <button
    type="button"
    onClick={onPress}
    disabled={Boolean(disabled)}
    aria-pressed={accessibilityState?.selected}
    aria-label={accessibilityLabel}
  >
    {children}
  </button>
);
export const TextInput = ({value, onChangeText, onSubmitEditing, placeholder}) => (
  <input
    value={value}
    placeholder={placeholder}
    onChange={(e) => onChangeText(e.target.value)}
    onKeyDown={(e) => e.key === "Enter" && onSubmitEditing?.()}
  />
);
export const FlatList = forwardRef(({data, renderItem, keyExtractor, ListEmptyComponent}, ref) => {
  useImperativeHandle(ref, () => ({scrollToIndex() {}, scrollToOffset() {}}));
  return (
    <div>
      {data.length
        ? data.map((item, index) => (
          <React.Fragment key={keyExtractor ? keyExtractor(item, index) : index}>{renderItem({item, index})}</React.Fragment>
        ))
        : ListEmptyComponent}
    </div>
  );
});
