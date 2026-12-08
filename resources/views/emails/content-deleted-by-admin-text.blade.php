Halo {{ $recipientName }},

@if ($contentType === 'komentar')
Kami menginformasikan bahwa komentar Anda pada utas "{{ $threadTitle }}" telah dihapus oleh administrator ({{ $deletedBy }}).
@if ($commentExcerpt)

Isi komentar: "{{ $commentExcerpt }}"
@endif
@else
Kami menginformasikan bahwa utas Anda yang berjudul "{{ $threadTitle }}" telah dihapus oleh administrator ({{ $deletedBy }}).
@endif

Mohon pastikan konten yang Anda bagikan tetap mengikuti pedoman komunitas Rembug. Jika Anda merasa penghapusan ini adalah sebuah kekeliruan, silakan hubungi tim pengelola Rembug.

Salam,
Tim Rembug
