import farmerAvatar from '@assets/avatars/avatar-farmer.png';
import scholarAvatar from '@assets/avatars/avatar-scholar.png';
import rulerAvatar from '@assets/avatars/avatar-ruler.png';
import merchantAvatar from '@assets/avatars/avatar-merchant.png';
import priestAvatar from '@assets/avatars/avatar-priest.png';

import type { CharacterRole } from './uiTypes';

export const AVATAR_BY_ROLE: Partial<Record<CharacterRole, string>> = {
  farmer: farmerAvatar,
  scholar: scholarAvatar,
  ruler: rulerAvatar,
  merchant: merchantAvatar,
  priest: priestAvatar,
};
