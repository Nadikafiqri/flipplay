<?php

declare(strict_types=1);

use FlipPlay\Engine\FlipPlayEngine;
use FlipPlay\Exception\DuplicateMediaException;
use FlipPlay\Exception\MediaNotFoundException;
use FlipPlay\Exception\UserNotFoundException;
use FlipPlay\Media\Anime;
use FlipPlay\Media\Drama;
use FlipPlay\Media\LightNovel;
use FlipPlay\Media\Manga;
use FlipPlay\Media\Media;
use FlipPlay\User\User;

require __DIR__ . '/autoload.php';

$engine = new FlipPlayEngine();

printTitle('FLIPPLAY ENGINE - DEMO OOP');

printSection('1. Menambahkan Media ke Katalog');
foreach (buildMediaItems() as $media) {
    try {
        $engine->addMedia($media);
        printSuccess(sprintf('%s ditambahkan ke katalog.', $media->getSummary()));
    } catch (DuplicateMediaException $exception) {
        printError($exception->getMessage());
    }
}

printSection('2. Daftar Media di Katalog');
printMediaTable($engine->listMedia());
printInfo(sprintf('Total media: %d', $engine->countMedia()));

printSection('3. Pencarian Media Berdasarkan Judul');
foreach (['frieren', 'one', 'naruto'] as $keyword) {
    $results = $engine->searchMedia($keyword);
    printInfo(sprintf('Pencarian "%s" menghasilkan %d media.', $keyword, count($results)));

    if ($results === []) {
        printError('Tidak ada judul yang cocok.');
        continue;
    }

    foreach ($results as $media) {
        echo '    - ' . $media->getSummary() . PHP_EOL;
    }
}

printSection('4. Detail Media');
try {
    printMediaDetail($engine->getMediaDetail(3));
} catch (MediaNotFoundException $exception) {
    printError($exception->getMessage());
}

printSection('5. Koleksi Media Milik User');
$user = new User(1, 'Rina');
$engine->registerUser($user);
printSuccess(sprintf('User "%s" terdaftar dengan ID %d.', $user->getName(), $user->getId()));

foreach ([1, 3, 6] as $mediaId) {
    try {
        $engine->addMediaToUser($user->getId(), $mediaId);
        $media = $engine->getMediaDetail($mediaId);
        printSuccess(sprintf('%s ditambahkan ke koleksi %s.', $media->getTitle(), $user->getName()));
    } catch (MediaNotFoundException | DuplicateMediaException $exception) {
        printError($exception->getMessage());
    }
}

printInfo(sprintf('Koleksi %s (%d media):', $user->getName(), count($engine->getUserCollection($user->getId()))));
printMediaTable($engine->getUserCollection($user->getId()));

printSection('6. Uji Error');
try {
    $engine->getMediaDetail(99);
} catch (MediaNotFoundException $exception) {
    printError($exception->getMessage());
}

try {
    $engine->addMediaToUser(1, 1);
} catch (DuplicateMediaException $exception) {
    printError($exception->getMessage());
}

try {
    $engine->getUserCollection(99);
} catch (UserNotFoundException $exception) {
    printError($exception->getMessage());
}

printSection('7. Ringkasan');
printInfo(sprintf('Total media di katalog : %d', $engine->countMedia()));
printInfo(sprintf('Total user terdaftar   : %d', $engine->countUsers()));
printInfo(sprintf('Total koleksi Rina     : %d', count($engine->getUserCollection(1))));
printSuccess('Simulasi selesai tanpa error yang tidak tertangani.');

/**
 * @return Media[]
 */
function buildMediaItems(): array
{
    return [
        new Anime(1, 'Sousou no Frieren', 'Fantasy', 2023, 9.2, 28, 'Madhouse'),
        new Anime(2, 'Chainsaw Man', 'Action', 2022, 8.7, 12, 'MAPPA'),
        new Manga(3, 'One Piece', 'Adventure', 1997, 9.0, 1100, 'Eiichiro Oda', 'Ongoing'),
        new Manga(4, 'Vagabond', 'Historical', 1998, 9.1, 327, 'Takehiko Inoue', 'Hiatus'),
        new Drama(5, 'Alice in Borderland', 'Thriller', 2020, 8.5, 16, 'Netflix', 'Japan'),
        new LightNovel(6, 'Re:Zero', 'Isekai', 2014, 8.8, 30, 'Tappei Nagatsuki', 'Ongoing'),
    ];
}

function printTitle(string $title): void
{
    echo str_repeat('=', 64) . PHP_EOL;
    echo ' ' . $title . PHP_EOL;
    echo str_repeat('=', 64) . PHP_EOL;
}

function printSection(string $title): void
{
    echo PHP_EOL . '[' . $title . ']' . PHP_EOL;
    echo str_repeat('-', 64) . PHP_EOL;
}

function printInfo(string $message): void
{
    echo '  ' . $message . PHP_EOL;
}

function printSuccess(string $message): void
{
    echo '  [OK] ' . $message . PHP_EOL;
}

function printError(string $message): void
{
    echo '  [!] ' . $message . PHP_EOL;
}

/**
 * @param Media[] $mediaList
 */
function printMediaTable(array $mediaList): void
{
    if ($mediaList === []) {
        echo '  (tidak ada media)' . PHP_EOL;
        return;
    }

    printf("  %-4s %-12s %-30s %-6s %-6s" . PHP_EOL, 'ID', 'Tipe', 'Judul', 'Tahun', 'Rating');
    echo '  ' . str_repeat('-', 62) . PHP_EOL;

    foreach ($mediaList as $media) {
        printf(
            "  %-4d %-12s %-30s %-6d %-6.1f" . PHP_EOL,
            $media->getId(),
            $media->getType(),
            $media->getTitle(),
            $media->getYear(),
            $media->getRating()
        );
    }
}

function printMediaDetail(Media $media): void
{
    echo '  Judul   : ' . $media->getTitle() . PHP_EOL;
    echo '  Tipe    : ' . $media->getType() . PHP_EOL;
    echo '  Genre   : ' . $media->getGenre() . PHP_EOL;
    echo '  Tahun   : ' . $media->getYear() . PHP_EOL;
    echo '  Rating  : ' . number_format($media->getRating(), 1) . PHP_EOL;
    echo '  Detail  : ' . $media->getDetails() . PHP_EOL;
}
