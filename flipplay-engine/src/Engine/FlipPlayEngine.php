<?php

declare(strict_types=1);

namespace FlipPlay\Engine;

use FlipPlay\Exception\MediaNotFoundException;
use FlipPlay\Exception\UserNotFoundException;
use FlipPlay\Library\Library;
use FlipPlay\Media\Media;
use FlipPlay\User\User;

class FlipPlayEngine
{
    private Library $catalog;

    /** @var array<int, User> */
    private array $users = [];

    public function __construct()
    {
        $this->catalog = new Library();
    }

    public function addMedia(Media $media): void
    {
        $this->catalog->add($media);
    }

    /** @return Media[] */
    public function listMedia(): array
    {
        return $this->catalog->all();
    }

    /** @return Media[] */
    public function searchMedia(string $keyword): array
    {
        return $this->catalog->searchByTitle($keyword);
    }

    public function getMediaDetail(int $id): Media
    {
        $media = $this->catalog->findById($id);

        if ($media === null) {
            throw new MediaNotFoundException("Media dengan ID {$id} tidak ditemukan.");
        }

        return $media;
    }

    public function registerUser(User $user): void
    {
        $this->users[$user->getId()] = $user;
    }

    public function addMediaToUser(int $userId, int $mediaId): void
    {
        $user = $this->getUser($userId);
        $media = $this->getMediaDetail($mediaId);

        $user->addToCollection($media);
    }

    public function getUser(int $userId): User
    {
        if (!isset($this->users[$userId])) {
            throw new UserNotFoundException("User dengan ID {$userId} tidak ditemukan.");
        }

        return $this->users[$userId];
    }

    /** @return Media[] */
    public function getUserCollection(int $userId): array
    {
        return $this->getUser($userId)->getCollection()->all();
    }

    public function countMedia(): int
    {
        return $this->catalog->count();
    }

    public function countUsers(): int
    {
        return count($this->users);
    }
}
