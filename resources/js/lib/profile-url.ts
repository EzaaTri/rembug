type ProfileUser = { username: string };

/** URL profil publik pengguna: /u/{username}. ID database tidak pernah ditampilkan di URL. */
export function profileUrl(user: ProfileUser): string {
    return `/u/${encodeURIComponent(user.username)}`;
}
