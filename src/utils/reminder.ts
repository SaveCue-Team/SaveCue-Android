export function formatDate(timestamp: number) {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return '';

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');

    return `${day}/${month}/${date.getFullYear()}`;
}

export function formatTime(timestamp: number) {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return '';

    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${hours}:${minutes}`;
}

export function parseReminder(
    dateText: string,
    timeText: string
): number | null {
    if (!dateText.trim() && !timeText.trim()) return null;

    if (!dateText.trim() || !timeText.trim()) {
        throw new Error('Vui lòng nhập đầy đủ ngày và giờ nhắc.');
    }

    const dateMatch = dateText.trim().match(
        /^(\d{2})\/(\d{2})\/(\d{4})$/
    );

    const timeMatch = timeText.trim().match(
        /^([01]\d|2[0-3]):([0-5]\d)$/
    );

    if (!dateMatch) {
        throw new Error('Ngày phải có định dạng DD/MM/YYYY.');
    }

    if (!timeMatch) {
        throw new Error('Giờ phải có định dạng HH:mm.');
    }

    const day = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const year = Number(dateMatch[3]);
    const hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);

    const date = new Date(
        year,
        month - 1,
        day,
        hours,
        minutes,
        0,
        0
    );

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        throw new Error('Ngày tháng không hợp lệ.');
    }

    if (date.getTime() <= Date.now()) {
        throw new Error('Thời gian nhắc phải nằm trong tương lai.');
    }

    return date.getTime();
}

export function createReminderDate(
    dateText: string,
    timeText: string
): Date {
    const dateMatch = dateText.match(
        /^(\d{2})\/(\d{2})\/(\d{4})$/
    );

    const timeMatch = timeText.match(
        /^([01]\d|2[0-3]):([0-5]\d)$/
    );

    if (dateMatch) {
        const day = Number(dateMatch[1]);
        const month = Number(dateMatch[2]);
        const year = Number(dateMatch[3]);

        const hours = timeMatch ? Number(timeMatch[1]) : 9;
        const minutes = timeMatch ? Number(timeMatch[2]) : 0;

        const date = new Date(
            year,
            month - 1,
            day,
            hours,
            minutes
        );

        if (
            date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day
        ) {
            return date;
        }
    }

    return new Date();
}
