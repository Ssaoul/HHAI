import React from 'react';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface TabIconProps {
  route: {
    name: string;
  };
  focused: boolean;
  color: string;
  size: number;
}

const TabIcon: React.FC<TabIconProps> = ({ route, focused, color, size }) => {
  let iconName = '';

  switch (route.name) {
    case 'Home':
      iconName = focused ? 'home' : 'home-outline';
      break;
    case 'Workouts':
      iconName = focused ? 'dumbbell' : 'dumbbell';
      break;
    case 'Progress':
      iconName = focused ? 'chart-line' : 'chart-line-variant';
      break;
    case 'AICoach':
      iconName = focused ? 'robot' : 'robot-outline';
      break;
    case 'Profile':
      iconName = focused ? 'account' : 'account-outline';
      break;
    default:
      iconName = 'circle';
  }

  return <Icon name={iconName} size={size} color={color} />;
};

export default TabIcon;