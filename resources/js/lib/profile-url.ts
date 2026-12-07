type ProfileUser = { username: string };

// URL profil publik pengguna berdasarkan username (/u/{username})
export function profileUrl(user: ProfileUser): string {
    return `/u/${encodeURIComponent(user.username)}`;
}
