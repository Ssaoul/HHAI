import React from 'react';
import { View } from 'react-native';
import SimpleTabNavigator from './SimpleTabNavigator';

export type MainStackParamList = {
  HomeTabs: undefined;
};

const MainNavigator: React.FC = () => {
  return (
    <View style={{ flex: 1 }}>
      <SimpleTabNavigator />
    </View>
  );
};

export default MainNavigator;