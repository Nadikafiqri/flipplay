<?php

declare(strict_types=1);

namespace FlipPlay\Media;

final class LightNovel extends Media
{
    public function __construct(
        int $id,
        string $title,
        string $genre,
        int $year,
        float $rating,
        private int $volumes,
        private string $author,
        private string $status
    ) {
        parent::__construct($id, $title, $genre, $year, $rating);
    }

    public function getType(): string
    {
        return 'Light Novel';
    }

    public function getDetails(): string
    {
        return sprintf(
            '%d volume - %s - %s',
            $this->volumes,
            $this->author,
            $this->status
        );
    }

    public function getVolumes(): int
    {
        return $this->volumes;
    }

    public function getAuthor(): string
    {
        return $this->author;
    }

    public function getStatus(): string
    {
        return $this->status;
    }
}
