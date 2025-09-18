import React from 'react';
import { Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface SimpleTabIconProps {
  route: {
    name: string;
  };
  focused: boolean;
  color: string;
  size: number;
}

const SimpleTabIcon: React.FC<SimpleTabIconProps> = ({ route, focused, color, size }) => {
  let iconName = '';

  switch (route.name) {
    case 'Home':
      iconName = focused ? 'home' : 'home-outline';
      break;
    default:
      iconName = 'circle';
  }

  // Fallback to text if icons fail
  try {
    return <Icon name={iconName} size={size} color={color} />;
  } catch (error) {
    return <Text style={{ color, fontSize: 12 }}>🏠</Text>;
  }
};

export default SimpleTabIcon;