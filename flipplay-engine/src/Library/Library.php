<?php

declare(strict_types=1);

namespace FlipPlay\Library;

use FlipPlay\Exception\DuplicateMediaException;
use FlipPlay\Media\Media;

class Library
{
    /** @var Media[] */
    private array $items = [];

    public function __construct(private string $name = 'Katalog FlipPlay')
    {
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function add(Media $media): void
    {
        if ($this->findById($media->getId()) !== null) {
            throw new DuplicateMediaException(
                sprintf("Media '%s' sudah ada di %s.", $media->getTitle(), $this->name)
            );
        }

        $this->items[] = $media;
    }

    /** @return Media[] */
    public function all(): array
    {
        return $this->items;
    }

    public function findById(int $id): ?Media
    {
        foreach ($this->items as $item) {
            if ($item->getId() === $id) {
                return $item;
            }
        }

        return null;
    }

    /** @return Media[] */
    public function searchByTitle(string $keyword): array
    {
        $keyword = trim($keyword);

        if ($keyword === '') {
            return [];
        }

        return array_values(array_filter(
            $this->items,
            static fn (Media $media): bool => stripos($media->getTitle(), $keyword) !== false
        ));
    }

    public function count(): int
    {
        return count($this->items);
    }
}
